#!/usr/bin/env python3
"""Mede WER do MP4 final e a diferença voz−música nos trechos de fala."""

from __future__ import annotations

import argparse
import json
import math
import re
import subprocess
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf

PROMO = Path(__file__).resolve().parents[1]
TIMING = PROMO / "out" / "timing.json"
VOICE = PROMO / "public" / "voice"
MUSIC = PROMO / "public" / "music" / "zelador-music-mix.wav"


def normalize_words(text: str) -> list[str]:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(char for char in text if unicodedata.category(char) != "Mn")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return text.split()


def edit_distance(reference: list[str], hypothesis: list[str]) -> int:
    previous = list(range(len(hypothesis) + 1))
    for i, ref in enumerate(reference, start=1):
        current = [i]
        for j, hyp in enumerate(hypothesis, start=1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (0 if ref == hyp else 1)))
        previous = current
    return previous[-1]


def transcribe(mp4: Path) -> str:
    from faster_whisper import WhisperModel

    wav = PROMO / "out" / "check-final.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp4), "-vn", "-ac", "1", "-ar", "16000", str(wav)],
        check=True,
    )
    model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(PROMO / "voice" / "models" / "whisper"))
    segments, _ = model.transcribe(str(wav), language="pt", beam_size=5)
    return " ".join(segment.text.strip() for segment in segments).strip()


def music_voice_levels(timing: dict) -> tuple[float, float, float]:
    duration = float(timing["totalDuration"])
    total_samples = int(round(duration * 48000))
    mask = np.zeros(total_samples, dtype=bool)
    voice_sum_sq = 0.0
    voice_count = 0

    for scene in timing["scenes"]:
        voice, rate = sf.read(str(VOICE / f"cena-{scene['number']:02d}.wav"), dtype="float32", always_2d=False)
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
                voice_sum_sq += float(np.sum(segment**2))
                voice_count += len(segment)
            g0 = max(0, int(round(float(sentence["start"]) * 48000)))
            g1 = min(total_samples, int(round(float(sentence["end"]) * 48000)))
            mask[g0:g1] = True

    music, rate = sf.read(str(MUSIC), dtype="float32", always_2d=True)
    if rate != 48000:
        raise SystemExit(f"música em {rate} Hz")
    music = music[:total_samples].astype(np.float64)
    music_speech = music[mask]
    voice_rms = math.sqrt(voice_sum_sq / max(1, voice_count))
    music_rms = math.sqrt(float(np.mean(music_speech**2))) if len(music_speech) else 0.0
    voice_db = 20 * math.log10(max(1e-12, voice_rms))
    music_db = 20 * math.log10(max(1e-12, music_rms))
    return voice_db, music_db, voice_db - music_db


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mp4", required=True)
    args = parser.parse_args()

    timing = json.loads(TIMING.read_text(encoding="utf-8"))
    reference = " ".join(sentence["text"] for scene in timing["scenes"] for sentence in scene["sentences"])
    transcript = transcribe(Path(args.mp4))
    ref_words = normalize_words(reference)
    hyp_words = normalize_words(transcript)
    wer = edit_distance(ref_words, hyp_words) / max(1, len(ref_words))
    voice_db, music_db, difference = music_voice_levels(timing)

    print(
        json.dumps(
            {
                "wer": round(wer, 4),
                "referenceWords": len(ref_words),
                "hypothesisWords": len(hyp_words),
                "transcript": transcript,
                "voiceRmsDb": round(voice_db, 2),
                "musicRmsDb": round(music_db, 2),
                "differenceDb": round(difference, 2),
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
