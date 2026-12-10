#!/usr/bin/env python3
"""
MIXAGEM entre voz e trilha base.

A geração da música (music/generate.py) não lê a voz. É aqui, na mixagem, que
a trilha duckada é escalada para ficar 17 dB RMS abaixo da voz nos trechos de
fala. O arquivo gerado é o que o Remotion usa no vídeo.

Saída: public/music/zelador-music-mix.wav
Relatório: out/audio/music-mix-report.json
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
import soundfile as sf

PROMO = Path(__file__).resolve().parents[1]
TIMING = PROMO / "out" / "timing.json"
VOICE_DIR = PROMO / "public" / "voice"
BASE = PROMO / "public" / "music" / "zelador-music.wav"
MIX = PROMO / "public" / "music" / "zelador-music-mix.wav"
REPORT = PROMO / "out" / "audio" / "music-mix-report.json"

TARGET_DIFF_DB = 17.0
SR = 48000


def main() -> int:
    timing = json.loads(TIMING.read_text(encoding="utf-8"))
    duration = float(timing["totalDuration"])
    total = int(round(duration * SR))
    mask = np.zeros(total, dtype=bool)
    voice_sum = 0.0
    voice_count = 0

    for scene in timing["scenes"]:
        voice, rate = sf.read(str(VOICE_DIR / f"cena-{scene['number']:02d}.wav"), dtype="float32", always_2d=False)
        if rate != 24000:
            raise SystemExit(f"voz da cena {scene['number']} em {rate} Hz")
        lead = float(scene["leadPaddingSeconds"])
        for sentence in scene["sentences"]:
            start = float(sentence["start"]) - float(scene["start"]) - lead
            end = float(sentence["end"]) - float(scene["start"]) - lead
            a = max(0, int(round(start * 24000)))
            b = min(len(voice), int(round(end * 24000)))
            if b > a:
                segment = voice[a:b].astype(np.float64)
                voice_sum += float(np.sum(segment**2))
                voice_count += len(segment)
            g0 = max(0, int(round(float(sentence["start"]) * SR)))
            g1 = min(total, int(round(float(sentence["end"]) * SR)))
            mask[g0:g1] = True

    music, rate = sf.read(str(BASE), dtype="float32", always_2d=True)
    if rate != SR:
        raise SystemExit(f"música em {rate} Hz")
    music = music[:total].astype(np.float64)
    voice_rms = math.sqrt(voice_sum / max(1, voice_count))
    music_rms = math.sqrt(float(np.mean(music[mask] ** 2))) if mask.any() else 0.0
    voice_db = 20.0 * math.log10(max(1e-12, voice_rms))
    music_db = 20.0 * math.log10(max(1e-12, music_rms))
    gain = 10.0 ** ((voice_db - TARGET_DIFF_DB - music_db) / 20.0)
    mixed = music * gain
    peak = float(np.max(np.abs(mixed)))
    if peak > 0.98:
        mixed *= 0.98 / peak

    MIX.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(MIX), (np.clip(mixed, -1.0, 1.0) * 32767.0).astype(np.int16), SR, subtype="PCM_16")
    mixed_db = 20.0 * math.log10(max(1e-12, float(np.sqrt(np.mean(mixed[mask] ** 2))))) if mask.any() else -120.0
    report = {
        "voiceRmsDb": round(voice_db, 2),
        "musicRmsDbInSpeech": round(mixed_db, 2),
        "voiceMinusMusicDb": round(voice_db - mixed_db, 2),
        "targetDiffDb": TARGET_DIFF_DB,
        "gain": round(gain, 4),
        "out": str(MIX.relative_to(PROMO)),
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"mix: voz {voice_db:.1f} dB, música {mixed_db:.1f} dB, diferença {voice_db - mixed_db:.1f} dB",
        flush=True,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
