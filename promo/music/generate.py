#!/usr/bin/env python3
"""
Gera a trilha BASE do vídeo: Ré maior, leve e otimista (pad, piano elétrico em arpejo,
baixo e bateria suave), determinística.

Entradas da geração: seed (constante ou ZELADOR_MUSIC_SEED), out/timing.json
(tempos de frase) e constantes deste script. Nenhum WAV de voz é lido aqui.
O duck é um envelope fixo de 17 dB nos trechos de fala. O nível relativo à voz
é aplicado depois, na mixagem (music/mix.py), como manda o brief.

Uso:
  .venv/bin/python music/generate.py [--out caminho.wav]
  .venv/bin/python music/generate.py --bless   # grava music/expected.json

`npm run music` nunca grava music/expected.json; use `npm run music:bless`.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

PROMO = Path(__file__).resolve().parents[1]
TIMING = PROMO / "out" / "timing.json"
DEFAULT_OUT = PROMO / "public" / "music" / "zelador-music.wav"
REPORT = PROMO / "out" / "audio" / "music-report.json"
EXPECTED = PROMO / "music" / "expected.json"

SAMPLE_RATE = 48000
SEED = int(os.environ.get("ZELADOR_MUSIC_SEED", "20261210"))
BPM = 92
DUCK_DB = 17.0
BASE_PEAK = 0.28


def speech_mask(timing: dict) -> tuple[np.ndarray, float]:
    duration = float(timing["totalDuration"])
    total_samples = int(round(duration * SAMPLE_RATE))
    mask = np.zeros(total_samples, dtype=bool)
    for scene in timing["scenes"]:
        for sentence in scene["sentences"]:
            start = max(0, int(round(float(sentence["start"]) * SAMPLE_RATE)))
            end = min(total_samples, int(round(float(sentence["end"]) * SAMPLE_RATE)))
            mask[start:end] = True
    return mask, duration


def note_frequency(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


# Ré maior, progressão luminosa I – vi – IV – V (Dmaj7 – Bm7 – Gmaj7 – A6), dois compassos cada.
CHORDS = [
    [50, 54, 57, 61],  # Dmaj7: D3 F#3 A3 C#4
    [47, 50, 54, 57],  # Bm7:   B2 D3 F#3 A3
    [43, 47, 50, 54],  # Gmaj7: G2 B2 D3 F#3
    [45, 49, 52, 54],  # A6:    A2 C#3 E3 F#3
]
BARS_PER_CHORD = 2
# Arpejo em colcheias (índices no acorde; +4 = mesma nota uma oitava acima).
ARPEGGIO = [0, 2, 4, 3, 5, 2, 6, 3]


def box_lowpass(signal: np.ndarray, taps: int) -> np.ndarray:
    kernel = np.ones(taps, dtype=np.float64) / taps
    return np.convolve(signal, kernel, mode="same")


def add_tone(buf: np.ndarray, start: float, freq: float, length: float, gain: float, decay: float,
             partials: tuple[tuple[float, float, float], ...], attack: float = 0.004) -> None:
    a = int(round(start * SAMPLE_RATE))
    if a >= len(buf):
        return
    n = min(len(buf) - a, int(round(length * SAMPLE_RATE)))
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    env = np.minimum(1.0, t / attack) * np.exp(-t * decay)
    tail = np.minimum(1.0, (length - t) / 0.03)
    env *= np.clip(tail, 0.0, 1.0)
    wave = np.zeros(n, dtype=np.float64)
    for ratio, amp, extra_decay in partials:
        wave += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * extra_decay)
    buf[a : a + n] += gain * env * wave


def stereo_delay(left: np.ndarray, right: np.ndarray, beat: float, feedback: float = 0.32, wet: float = 0.22):
    """Delay pingue-pongue de colcheia pontuada: dá espaço sem reverb pesado."""
    d = int(round(beat * 0.75 * SAMPLE_RATE))
    out_l = left.copy()
    out_r = right.copy()
    echo_l = np.zeros_like(left)
    echo_r = np.zeros_like(right)
    src_l, src_r = left * wet, right * wet
    for _ in range(5):
        shifted_l = np.zeros_like(left)
        shifted_r = np.zeros_like(right)
        shifted_l[d:] = src_r[:-d]
        shifted_r[d:] = src_l[:-d]
        echo_l += shifted_l
        echo_r += shifted_r
        src_l, src_r = shifted_l * feedback, shifted_r * feedback
    return out_l + echo_l, out_r + echo_r


def generate_base(duration: float) -> np.ndarray:
    rng = np.random.default_rng(SEED)
    total = int(round(duration * SAMPLE_RATE))
    beat = 60.0 / BPM
    bar = beat * 4
    chord_seconds = bar * BARS_PER_CHORD
    t = np.arange(total, dtype=np.float64) / SAMPLE_RATE

    pad_l = np.zeros(total)
    pad_r = np.zeros(total)
    keys_l = np.zeros(total)
    keys_r = np.zeros(total)
    bass = np.zeros(total)
    drums = np.zeros(total)

    # Pad: acordes sustentados, ataque lento, leve desafinação estéreo.
    chord_count = int(math.ceil(duration / chord_seconds))
    for index in range(chord_count):
        chord = CHORDS[index % len(CHORDS)]
        start = index * chord_seconds
        a = int(round(start * SAMPLE_RATE))
        b = min(total, int(round((start + chord_seconds + 0.6) * SAMPLE_RATE)))
        local = t[a:b] - start
        env = np.minimum(1.0, local / 1.2) * np.clip((chord_seconds + 0.6 - local) / 1.0, 0.0, 1.0)
        for midi in chord:
            f = note_frequency(midi + 12)
            for ratio, amp in ((1.0, 1.0), (2.0, 0.25), (3.0, 0.08)):
                pad_l[a:b] += 0.020 * amp * env * np.sin(2 * np.pi * f * ratio * 0.9986 * local)
                pad_r[a:b] += 0.020 * amp * env * np.sin(2 * np.pi * f * ratio * 1.0014 * local + 0.7)

    # Piano elétrico: arpejo em colcheias, com variação de dinâmica determinística.
    eighth = beat / 2
    steps = int(math.ceil(duration / eighth))
    for step in range(steps):
        start = step * eighth
        chord = CHORDS[int(start // chord_seconds) % len(CHORDS)]
        tones = chord + [n + 12 for n in chord]
        midi = tones[ARPEGGIO[step % len(ARPEGGIO)]] + 12
        velocity = (0.85 if step % 2 == 0 else 0.62) * (0.92 + 0.16 * rng.random())
        pan = 0.5 + 0.35 * math.sin(step * 0.9)
        add_tone(keys_l, start, note_frequency(midi), 1.6, 0.050 * velocity * (1.0 - pan) * 2,
                 2.6, ((1.0, 1.0, 0.0), (2.0, 0.32, 3.0), (3.0, 0.10, 6.0), (7.0, 0.035, 18.0)))
        add_tone(keys_r, start, note_frequency(midi), 1.6, 0.050 * velocity * pan * 2,
                 2.6, ((1.0, 1.0, 0.0), (2.0, 0.32, 3.0), (3.0, 0.10, 6.0), (7.0, 0.035, 18.0)))

    # Baixo: fundamental nos tempos 1 e 3, aproximação no "e" do 4.
    beats = int(math.ceil(duration / beat))
    for b_index in range(beats):
        start = b_index * beat
        chord = CHORDS[int(start // chord_seconds) % len(CHORDS)]
        root = chord[0] - 12 if chord[0] >= 45 else chord[0]
        pos = b_index % 4
        if pos in (0, 2):
            add_tone(bass, start, note_frequency(root), beat * 1.6, 0.11, 1.8,
                     ((1.0, 1.0, 0.0), (2.0, 0.22, 2.0)), attack=0.01)
        if pos == 3:
            add_tone(bass, start + beat / 2, note_frequency(root + 7), beat * 0.5, 0.06, 3.0,
                     ((1.0, 1.0, 0.0),), attack=0.01)

    # Bateria leve: bumbo macio (1 e 3), aro/estalo suave (2 e 4), shaker em semicolcheias.
    noise = rng.standard_normal(total)
    for b_index in range(beats):
        start = b_index * beat
        pos = b_index % 4
        a = int(round(start * SAMPLE_RATE))
        if pos in (0, 2):
            n = min(total - a, int(0.35 * SAMPLE_RATE))
            if n > 0:
                tt = np.arange(n) / SAMPLE_RATE
                sweep = 2 * np.pi * (48 * tt + 40 * (1 - np.exp(-tt * 30)) / 30)
                drums[a : a + n] += 0.16 * np.sin(sweep) * np.exp(-tt * 9.0)
        if pos in (1, 3):
            n = min(total - a, int(0.18 * SAMPLE_RATE))
            if n > 0:
                tt = np.arange(n) / SAMPLE_RATE
                drums[a : a + n] += 0.030 * noise[a : a + n] * np.exp(-tt * 28.0)
                drums[a : a + n] += 0.025 * np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 60.0)
    sixteenth = beat / 4
    shaker_noise = rng.standard_normal(total)
    for s_index in range(int(math.ceil(duration / sixteenth))):
        a = int(round(s_index * sixteenth * SAMPLE_RATE))
        n = min(total - a, int(0.06 * SAMPLE_RATE))
        if n > 0:
            tt = np.arange(n) / SAMPLE_RATE
            accent = 1.0 if s_index % 2 == 0 else 0.55
            drums[a : a + n] += 0.010 * accent * shaker_noise[a : a + n] * np.exp(-tt * 70.0)

    keys_l, keys_r = stereo_delay(keys_l, keys_r, beat)
    # Suaviza o ruído da bateria (tira o chiado agudo) sem perder o corpo do bumbo.
    drums = box_lowpass(drums, 5)
    left = pad_l + keys_l + bass + drums
    right = pad_r + keys_r + bass + drums

    stereo = np.stack([left, right], axis=1)
    peak = float(np.max(np.abs(stereo)))
    if peak > 0:
        stereo *= BASE_PEAK / peak

    fade_in = int(1.5 * SAMPLE_RATE)
    fade_out = int(3.0 * SAMPLE_RATE)
    if fade_in + fade_out < total:
        stereo[:fade_in] *= np.linspace(0.0, 1.0, fade_in)[:, None]
        stereo[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)[:, None]
    return stereo


def duck_envelope(mask: np.ndarray) -> np.ndarray:
    """Envelope de duck fixo de 17 dB em blocos de 10 ms, interpolado a 48 kHz."""
    step = SAMPLE_RATE // 100
    blocks = mask[: (len(mask) // step) * step].reshape(-1, step).any(axis=1)
    attack = 1.0 - math.exp(-1.0 / (0.15 * 100))
    release = 1.0 - math.exp(-1.0 / (0.35 * 100))
    envelope = np.empty(len(blocks), dtype=np.float64)
    current = 1.0
    for index, speaking in enumerate(blocks):
        target = 10.0 ** (-DUCK_DB / 20.0) if speaking else 1.0
        coefficient = attack if speaking else release
        current += coefficient * (target - current)
        envelope[index] = current
    positions = np.arange(len(blocks)) * step + step / 2
    return np.interp(np.arange(len(mask)), positions, envelope)


def rms_db(audio: np.ndarray, mask: np.ndarray) -> float:
    values = audio[mask]
    if len(values) == 0:
        return -120.0
    return 20.0 * math.log10(max(1e-12, float(np.sqrt(np.mean(values.astype(np.float64) ** 2)))))


def main() -> int:
    parser = argparse.ArgumentParser(description="Trilha base determinística do vídeo do Zelador")
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    parser.add_argument("--bless", action="store_true", help="grava music/expected.json")
    args = parser.parse_args()

    timing_bytes = TIMING.read_bytes()
    timing_sha256 = hashlib.sha256(timing_bytes).hexdigest()
    timing = json.loads(timing_bytes.decode("utf-8"))
    mask, duration = speech_mask(timing)
    ducked = generate_base(duration) * duck_envelope(mask)[:, None]

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out), (np.clip(ducked, -1.0, 1.0) * 32767.0).astype(np.int16), SAMPLE_RATE, subtype="PCM_16")
    digest = hashlib.md5(out.read_bytes()).hexdigest()
    music_rms = rms_db(ducked, mask)

    report = {
        "seed": SEED,
        "bpm": BPM,
        "duration": round(duration, 3),
        "duckDb": DUCK_DB,
        "musicRmsDbInSpeech": round(music_rms, 2),
        "md5": digest,
        "timingSha256": timing_sha256,
        "out": str(out.relative_to(PROMO)) if out.is_relative_to(PROMO) else str(out),
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if args.bless:
        EXPECTED.write_text(
            json.dumps(
                {
                    "seed": SEED,
                    "bpm": BPM,
                    "duckDb": DUCK_DB,
                    "timingSha256": timing_sha256,
                    "md5": digest,
                    "generatedBy": "music/generate.py --bless",
                    "note": "Depende só de seed + timing + constantes; o nível relativo à voz é aplicado em music/mix.py.",
                },
                ensure_ascii=False,
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )

    print(f"música base: {duration:.2f}s, duck {DUCK_DB:.0f} dB, RMS {music_rms:.1f} dB, md5 {digest}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
