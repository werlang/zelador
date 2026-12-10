#!/usr/bin/env python3
"""
Sintetiza a narração do vídeo com Kokoro pf_dora, uma frase por vez, e grava:

  public/voice/cena-NN.wav      áudio da cena (24 kHz, mono, PCM16)
  out/timing.json               tempos globais de cena e de frase
  src/generated/timing.json     cópia importada pelo Remotion

Regras:
- O texto falado vem de script/out/cena-NN.falado.txt (dicionário aplicado).
- A legenda usa script/out/cena-NN.txt (texto original, sem dicionário).
- Entre frases há uma pausa fixa declarada (SENTENCE_PAUSE_SECONDS).
- Cada cena tem padding declarado (LEAD_PADDING_SECONDS + TAIL_PADDING_SECONDS).
- Se existir voice/recorded/cena-NN.wav, ele substitui o TTS daquela cena;
  nesse caso o alinhamento usa timestamps de palavra do faster-whisper e,
  se não houver palavras, distribui as frases proporcionalmente ao texto.

Uso (a partir de promo/):
  .venv/bin/python voice/synthesize.py
"""

from __future__ import annotations

import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

PROMO = Path(__file__).resolve().parents[1]
PUBLIC = PROMO / "public"
VOICE_DIR = PUBLIC / "voice"
RECORDED_DIR = PROMO / "voice" / "recorded"
SCRIPT_OUT = PROMO / "script" / "out"
OUT_DIR = PROMO / "out"
GENERATED_DIR = PROMO / "src" / "generated"

SAMPLE_RATE = 24000
SENTENCE_PAUSE_SECONDS = 0.35
LEAD_PADDING_SECONDS = 0.5
TAIL_PADDING_SECONDS = 0.5
FPS = 30
VOICE = "pf_dora"
LANG_CODE = "p"
MODEL_REPO = "hexgrad/Kokoro-82M"

os.environ.setdefault("HF_HOME", str(PROMO / ".cache" / "huggingface"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

SENTENCE_END = re.compile(r"(?<=[.!?])\s+")


def split_sentences(text: str) -> list[str]:
    return [part.strip() for part in SENTENCE_END.split(text.strip()) if part.strip()]


def read_audio(path: Path):
    import soundfile as sf

    audio, rate = sf.read(str(path), dtype="float32", always_2d=False)
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if rate != SAMPLE_RATE:
        raise SystemExit(f"{path}: sample rate {rate}, esperado {SAMPLE_RATE}")
    return audio


def write_audio(path: Path, audio) -> None:
    import numpy as np
    import soundfile as sf

    path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(audio, -1.0, 1.0)
    sf.write(str(path), (clipped * 32767.0).astype(np.int16), SAMPLE_RATE, subtype="PCM_16")


def trim_silence(audio, threshold: float = 0.01, keep_seconds: float = 0.02):
    import numpy as np

    if len(audio) == 0:
        return audio
    peak = float(np.max(np.abs(audio)))
    if peak <= 0:
        return audio
    index = np.flatnonzero(np.abs(audio) > max(threshold, peak * 0.01))
    if len(index) == 0:
        return audio
    pad = int(keep_seconds * SAMPLE_RATE)
    start = max(0, int(index[0]) - pad)
    end = min(len(audio), int(index[-1]) + 1 + pad)
    return audio[start:end]


def normalize_recorded(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(source),
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(destination),
        ],
        check=True,
    )


def word_timestamps(path: Path) -> list[dict]:
    """Palavras com start/end em segundos; lista vazia se a transcrição falhar."""
    try:
        from faster_whisper import WhisperModel

        model = WhisperModel(
            "small",
            device="cpu",
            compute_type="int8",
            download_root=str(PROMO / "voice" / "models" / "whisper"),
        )
        segments, _ = model.transcribe(str(path), language="pt", beam_size=1, word_timestamps=True)
        words: list[dict] = []
        for segment in segments:
            for word in segment.words or []:
                text = word.word.strip()
                if text:
                    words.append({"text": text, "start": float(word.start), "end": float(word.end)})
        return words
    except Exception as exc:  # noqa: BLE001 - o fallback precisa continuar
        print(f"  aviso: alinhamento por palavra falhou ({type(exc).__name__}: {exc}); usando proporção", flush=True)
        return []


def proportional_bounds(texts: list[str], duration: float) -> list[tuple[float, float]]:
    weights = [max(1, len(text)) for text in texts]
    total = sum(weights)
    bounds: list[tuple[float, float]] = []
    cursor = 0.0
    for weight in weights:
        start = cursor
        cursor += duration * weight / total
        bounds.append((start, cursor))
    return bounds


def align_recorded(path: Path, originals: list[str]) -> list[tuple[float, float]]:
    audio = read_audio(path)
    duration = len(audio) / SAMPLE_RATE
    words = word_timestamps(path)
    if not words:
        return proportional_bounds(originals, duration)

    # Mapeia o texto original para os tempos de palavra por fração de caracteres.
    total_chars = sum(max(1, len(text)) for text in originals)
    bounds: list[tuple[float, float]] = []
    cursor_chars = 0
    for text in originals:
        start_fraction = cursor_chars / total_chars
        cursor_chars += max(1, len(text))
        end_fraction = cursor_chars / total_chars
        start_word = words[min(len(words) - 1, math.floor(start_fraction * len(words)))]
        end_word = words[min(len(words) - 1, max(0, math.ceil(end_fraction * len(words)) - 1))]
        bounds.append((start_word["start"], end_word["end"]))
    return bounds


def synthesize_sentences(spoken_sentences: list[str], pipeline):
    import numpy as np
    import torch

    torch.manual_seed(0)
    np.random.seed(0)
    silence = np.zeros(int(SENTENCE_PAUSE_SECONDS * SAMPLE_RATE), dtype=np.float32)
    pieces = []
    bounds: list[tuple[float, float]] = []
    cursor = 0
    for index, sentence in enumerate(spoken_sentences):
        chunks = [result.audio.detach().cpu().numpy().reshape(-1) for result in pipeline(sentence, voice=VOICE, speed=1.0)]
        audio = trim_silence(np.concatenate(chunks) if chunks else np.zeros(0, dtype=np.float32))
        start = cursor / SAMPLE_RATE
        cursor += len(audio)
        end = cursor / SAMPLE_RATE
        bounds.append((start, end))
        pieces.append(audio)
        if index < len(spoken_sentences) - 1:
            pieces.append(silence)
            cursor += len(silence)
    return (np.concatenate(pieces) if pieces else np.zeros(0, dtype=np.float32)), bounds


def main() -> int:
    narration = json.loads((SCRIPT_OUT / "narracao.json").read_text(encoding="utf-8"))
    scenes = narration["cenas"]
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    GENERATED_DIR.mkdir(parents=True, exist_ok=True)

    pipeline = None
    timing_scenes = []
    cursor = 0.0

    for scene in scenes:
        number = int(scene["numero"])
        original_sentences = split_sentences(scene["original"])
        spoken_sentences = split_sentences(scene["falado"])
        if len(original_sentences) != len(spoken_sentences):
            raise SystemExit(
                f"cena {number}: {len(original_sentences)} frases no original e "
                f"{len(spoken_sentences)} no texto falado"
            )

        recorded = RECORDED_DIR / f"cena-{number:02d}.wav"
        audio_path = VOICE_DIR / f"cena-{number:02d}.wav"
        source = "kokoro"

        if recorded.exists():
            source = "recorded"
            normalized = VOICE_DIR / f".recorded-cena-{number:02d}.wav"
            normalize_recorded(recorded, normalized)
            normalized.replace(audio_path)
            audio = read_audio(audio_path)
            bounds = align_recorded(audio_path, original_sentences)
        else:
            if pipeline is None:
                from kokoro import KPipeline

                print("Carregando Kokoro pf_dora ...", flush=True)
                pipeline = KPipeline(lang_code=LANG_CODE, repo_id=MODEL_REPO)
            print(f"cena {number:02d}: sintetizando {len(spoken_sentences)} frase(s) ...", flush=True)
            audio, bounds = synthesize_sentences(spoken_sentences, pipeline)
            write_audio(audio_path, audio)

        audio_duration = len(audio) / SAMPLE_RATE
        duration = LEAD_PADDING_SECONDS + audio_duration + TAIL_PADDING_SECONDS
        sentences = []
        for sentence, (start, end) in zip(original_sentences, bounds):
            sentences.append(
                {
                    "text": sentence,
                    "start": round(cursor + LEAD_PADDING_SECONDS + start, 3),
                    "end": round(cursor + LEAD_PADDING_SECONDS + end, 3),
                }
            )

        timing_scenes.append(
            {
                "number": number,
                "title": scene["titulo"],
                "audioFile": f"voice/cena-{number:02d}.wav",
                "source": source,
                "audioDuration": round(audio_duration, 3),
                "paddingSeconds": round(LEAD_PADDING_SECONDS + TAIL_PADDING_SECONDS, 3),
                "leadPaddingSeconds": LEAD_PADDING_SECONDS,
                "duration": round(duration, 3),
                "start": round(cursor, 3),
                "end": round(cursor + duration, 3),
                "sentences": sentences,
            }
        )
        print(
            f"  cena {number:02d}: áudio {audio_duration:6.2f}s + padding "
            f"{LEAD_PADDING_SECONDS + TAIL_PADDING_SECONDS:.2f}s = {duration:6.2f}s",
            flush=True,
        )
        cursor += duration

    payload = {
        "fps": FPS,
        "voice": VOICE,
        "sentencePauseSeconds": SENTENCE_PAUSE_SECONDS,
        "paddingSeconds": LEAD_PADDING_SECONDS + TAIL_PADDING_SECONDS,
        "totalDuration": round(cursor, 3),
        "totalSentences": sum(len(scene["sentences"]) for scene in timing_scenes),
        "scenes": timing_scenes,
    }

    rendered = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    (OUT_DIR / "timing.json").write_text(rendered, encoding="utf-8")
    (GENERATED_DIR / "timing.json").write_text(rendered, encoding="utf-8")
    print(f"\nTiming: {OUT_DIR / 'timing.json'} ({cursor:.2f}s, {payload['totalSentences']} frases)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
