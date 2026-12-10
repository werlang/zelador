#!/usr/bin/env python3
"""
Gera a trilha do vídeo: pad calmo + lo-fi leve, determinístico (seed fixa),
duração lida de out/timing.json, com fade in/out e duck sob a voz.

O duck é calculado a partir dos tempos de frase do timing. A música é escalada
para ficar 17 dB (RMS) abaixo da voz nos trechos com fala — dentro da meta de
15–20 dB. As duas trilhas são medidas com a mesma janela de fala.

Uso:
  .venv/bin/python music/generate.py [--out caminho.wav]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

PROMO = Path(__file__).resolve().parents[1]
TIMING = PROMO / "out" / "timing.json"
DEFAULT_OUT = PROMO / "public" / "music" / "zelador-music.wav"
REPORT = PROMO / "out" / "audio" / "music-report.json"

SAMPLE_RATE = 48000
SEED = 20261210
BPM = 76
TARGET_DUCK_DB = 17.0
BASE_PEAK = 0.28


def read_voice(path: Path) -> np.ndarray:
    audio, rate = sf.read(str(path), dtype="float32", always_2d=False)
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if rate != 24000:
        raise SystemExit(f"{path}: sample rate {rate}, esperado 24000")
    return audio


def speech_mask_and_voice_rms(timing: dict) -> tuple[np.ndarray, float, float]:
    duration = float(timing["totalDuration"])
    total_samples = int(round(duration * SAMPLE_RATE))
    mask = np.zeros(total_samples, dtype=bool)
    sum_squares = 0.0
    count = 0

    for scene in timing["scenes"]:
        voice = read_voice(PROMO / "public" / scene["audioFile"])
        lead = float(scene["leadPaddingSeconds"])
        for sentence in scene["sentences"]:
            start = float(sentence["start"]) - float(scene["start"]) - lead
            end = float(sentence["end"]) - float(scene["start"]) - lead
            a = max(0, int(round(start * 24000)))
            b = min(len(voice), int(round(end * 24000)))
            if b <= a:
                continue
            segment = voice[a:b]
            sum_squares += float(np.sum(segment.astype(np.float64) ** 2))
            count += len(segment)
            start_global = int(round(float(sentence["start"]) * SAMPLE_RATE))
            end_global = min(total_samples, int(round(float(sentence["end"]) * SAMPLE_RATE)))
            mask[max(0, start_global) : max(0, end_global)] = True

    rms = math.sqrt(sum_squares / max(1, count))
    return mask, rms, duration


def note_frequency(midi: int) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


CHORDS = [
    [45, 48, 52],  # A2 C3 E3 (Am)
    [41, 45, 48],  # F2 A2 C3 (F)
    [48, 52, 55],  # C3 E3 G3 (C)
    [43, 47, 50],  # G2 B2 D3 (G)
]


def lowpass_noise(noise: np.ndarray, taps: int = 33) -> np.ndarray:
    kernel = np.ones(taps, dtype=np.float64) / taps
    return np.convolve(noise, kernel, mode="same")


def generate_base(duration: float) -> np.ndarray:
    rng = np.random.default_rng(SEED)
    total = int(round(duration * SAMPLE_RATE))
    left = np.zeros(total, dtype=np.float64)
    right = np.zeros(total, dtype=np.float64)
    beat = 60.0 / BPM
    beats_per_chord = 8
    chord_seconds = beat * beats_per_chord
    t = np.arange(total, dtype=np.float64) / SAMPLE_RATE

    # Pads: acordes longos, ataque/release suaves, levemente desafinados L/R.
    for chord_index, chord in enumerate(CHORDS):
        start = chord_index * chord_seconds
        end = min(duration, start + chord_seconds)
        if start >= duration:
            break
        a = int(round(start * SAMPLE_RATE))
        b = int(round(end * SAMPLE_RATE))
        local_t = t[a:b] - start
        attack = np.minimum(1.0, local_t / 2.0)
        release = np.minimum(1.0, np.maximum(0.0, (end - start - local_t) / 2.0))
        envelope = np.minimum(attack, release)
        for midi in chord:
            freq = note_frequency(midi)
            left[a:b] += 0.055 * envelope * np.sin(2 * np.pi * (freq - 0.7) * local_t)
            right[a:b] += 0.055 * envelope * np.sin(2 * np.pi * (freq + 0.7) * local_t)
            left[a:b] += 0.012 * envelope * np.sin(2 * np.pi * freq * 2 * local_t)
            right[a:b] += 0.012 * envelope * np.sin(2 * np.pi * freq * 2 * local_t)

    # Lo-fi leve: kick, snare de ruído e hi-hat de ruído, bem baixos (vetorizado).
    position = (t % chord_seconds) / beat
    beat_index = np.floor(position).astype(np.int64)
    phase = position - beat_index
    noise_l = rng.standard_normal(total)
    noise_r = rng.standard_normal(total)

    kick_mask = (beat_index % 4) == 0
    kick = np.sin(2 * np.pi * 52.0 * (phase * beat)) * np.exp(-phase * 12.0)
    left[kick_mask] += 0.12 * kick[kick_mask]
    right[kick_mask] += 0.12 * kick[kick_mask]

    snare_mask = np.isin(beat_index % 4, [1, 3])
    snare_env = np.exp(-phase * 7.0)
    left[snare_mask] += 0.045 * snare_env[snare_mask] * noise_l[snare_mask]
    right[snare_mask] += 0.045 * snare_env[snare_mask] * noise_r[snare_mask]

    hat_mask = ((beat_index % 2) == 0) | (phase > 0.5)
    hat_env = np.exp(-phase * 30.0)
    left[hat_mask] += 0.018 * hat_env[hat_mask] * noise_l[hat_mask]
    right[hat_mask] += 0.018 * hat_env[hat_mask] * noise_r[hat_mask]

    # Ruído de vinil bem discreto, com low-pass por média móvel.
    left += 0.012 * lowpass_noise(rng.standard_normal(total))
    right += 0.012 * lowpass_noise(rng.standard_normal(total))

    stereo = np.stack([left, right], axis=1)
    peak = float(np.max(np.abs(stereo)))
    if peak > 0:
        stereo *= BASE_PEAK / peak

    fade_in = int(2.0 * SAMPLE_RATE)
    fade_out = int(3.0 * SAMPLE_RATE)
    if fade_in + fade_out < total:
        stereo[:fade_in] *= np.linspace(0.0, 1.0, fade_in)[:, None]
        stereo[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)[:, None]
    return stereo


def duck_envelope(mask: np.ndarray) -> np.ndarray:
    """Envelope de duck em blocos de 10 ms; interpola para a taxa de 48 kHz."""
    step = SAMPLE_RATE // 100
    blocks = mask[: (len(mask) // step) * step].reshape(-1, step).any(axis=1)
    attack = 1.0 - math.exp(-1.0 / (0.15 * 100))
    release = 1.0 - math.exp(-1.0 / (0.35 * 100))
    envelope = np.empty(len(blocks), dtype=np.float64)
    current = 1.0
    for index, speaking in enumerate(blocks):
        target = 10.0 ** (-15.0 / 20.0) if speaking else 1.0
        coefficient = attack if speaking else release
        current += coefficient * (target - current)
        envelope[index] = current
    positions = np.arange(len(blocks)) * step + step / 2
    return np.interp(np.arange(len(mask)), positions, envelope)


def rms_db(audio: np.ndarray, mask: np.ndarray | None = None) -> float:
    values = audio if mask is None else audio[mask]
    if len(values) == 0:
        return -120.0
    return 20.0 * math.log10(max(1e-12, float(np.sqrt(np.mean(values.astype(np.float64) ** 2)))))


def main() -> int:
    parser = argparse.ArgumentParser(description="Trilha determinística do vídeo do Zelador")
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    args = parser.parse_args()

    timing = json.loads(TIMING.read_text(encoding="utf-8"))
    mask, voice_rms, duration = speech_mask_and_voice_rms(timing)
    music = generate_base(duration)
    ducked = music * duck_envelope(mask)[:, None]

    speech_music_rms = rms_db(ducked, mask)
    voice_db = 20.0 * math.log10(max(1e-12, voice_rms))
    current_diff = voice_db - speech_music_rms
    scale = 10.0 ** ((current_diff - TARGET_DUCK_DB) / 20.0)
    ducked *= scale
    speech_music_rms = rms_db(ducked, mask)

    peak = float(np.max(np.abs(ducked)))
    if peak > 0.98:
        ducked *= 0.98 / peak

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out), (np.clip(ducked, -1.0, 1.0) * 32767.0).astype(np.int16), SAMPLE_RATE, subtype="PCM_16")

    digest = hashlib.md5(out.read_bytes()).hexdigest()
    report = {
        "seed": SEED,
        "bpm": BPM,
        "duration": round(duration, 3),
        "voiceRmsDb": round(voice_db, 2),
        "musicRmsDbInSpeech": round(speech_music_rms, 2),
        "voiceMinusMusicDb": round(voice_db - speech_music_rms, 2),
        "targetDb": TARGET_DUCK_DB,
        "md5": digest,
        "out": str(out.relative_to(PROMO)) if out.is_relative_to(PROMO) else str(out),
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"música: {duration:.2f}s, voz {voice_db:.1f} dB RMS, música {speech_music_rms:.1f} dB RMS, "
        f"diferença {voice_db - speech_music_rms:.1f} dB, md5 {digest}",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
