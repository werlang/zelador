#!/usr/bin/env python3
"""
Sintetiza a narração do vídeo com Gemini 3.8 Flash TTS (uma chamada por cena) e grava:

  public/voice/cena-NN.wav      áudio da cena (24 kHz, mono, PCM16)
  out/timing.json               tempos globais de cena e de frase
  src/generated/timing.json     cópia importada pelo Remotion

Regras:
- O texto enviado ao TTS é o original da cena (script/out/cena-NN.txt) com o
  dicionário curto de script/pronuncia-gemini.json; o dicionário do Kokoro
  (script/pronuncia.json) não é usado aqui, porque o Gemini já pronuncia bem
  siglas e nomes em inglês.
- Precisa de GEMINI_API_KEY no ambiente. As respostas ficam em cache em
  voice/cache/<sha256>.wav (chave = modelo + voz + estilo + texto), então
  regenerar sem mudar o roteiro não chama a API de novo.
- Os tempos de frase vêm de timestamps de palavra do faster-whisper sobre o
  áudio da cena (o mesmo alinhamento usado para gravação humana).
- A legenda usa script/out/cena-NN.txt (texto original, sem dicionário).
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
TTS_MODEL = os.environ.get("ZELADOR_TTS_MODEL", "gemini-3.8-flash-tts")
VOICE = os.environ.get("ZELADOR_TTS_VOICE", "Sulafat")
STYLE = os.environ.get(
    "ZELADOR_TTS_STYLE",
    "warm, clear and friendly Brazilian Portuguese narrator, like a teacher explaining calmly to colleagues; relaxed pace",
)
CACHE_DIR = PROMO / "voice" / "cache"
GEMINI_DICT = PROMO / "script" / "pronuncia-gemini.json"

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

    # Cada frase recebe um bloco contíguo de palavras do whisper, na proporção do
    # número de palavras do roteiro. Blocos não se sobrepõem por construção, então
    # as legendas nunca se cruzam; o corte fica no meio da pausa entre as frases.
    counts = [max(1, len(text.split())) for text in originals]
    total_words = sum(counts)
    cuts = [0]
    acc = 0
    for count in counts[:-1]:
        acc += count
        cuts.append(min(len(words) - 1, max(cuts[-1] + 1, round(acc / total_words * len(words)))))
    cuts.append(len(words))
    bounds: list[tuple[float, float]] = []
    for index in range(len(originals)):
        first = words[cuts[index]]
        last = words[max(cuts[index], cuts[index + 1] - 1)]
        start = first["start"]
        end = last["end"]
        if index + 1 < len(originals):
            following = words[cuts[index + 1]]["start"]
            end = min(end, following)
        if index == len(originals) - 1:
            end = max(end, duration - 0.05)
        bounds.append((start, end))
    return bounds


def apply_gemini_dictionary(text: str) -> str:
    if not GEMINI_DICT.exists():
        return text
    mapping = json.loads(GEMINI_DICT.read_text(encoding="utf-8"))
    for key in sorted(mapping, key=len, reverse=True):
        text = re.sub(rf"(?<![\w]){re.escape(key)}(?![\w])", mapping[key], text, flags=re.IGNORECASE)
    return text


def gemini_tts(text: str) -> Path:
    """Chama o Gemini TTS (ou usa o cache) e devolve um WAV 24 kHz mono PCM16."""
    import base64
    import hashlib
    import time
    import urllib.error
    import urllib.request

    key = hashlib.sha256("\n".join([TTS_MODEL, VOICE, STYLE, text]).encode("utf-8")).hexdigest()
    cached = CACHE_DIR / f"{key}.wav"
    if cached.exists():
        return cached

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise SystemExit("GEMINI_API_KEY ausente: exporte a chave antes de npm run voice")

    body = {
        "contents": [{"role": "user", "parts": [{"text": text, "speech_metadata": {"style": STYLE}}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"voice": VOICE}},
        },
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{TTS_MODEL}:generateContent"
    request = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
        method="POST",
    )
    payload = None
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                payload = json.loads(response.read().decode("utf-8"))
            break
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "replace")[:400]
            if exc.code in (429, 500, 502, 503, 504) and attempt < 4:
                wait = 5 * (2**attempt)
                print(f"  Gemini HTTP {exc.code}; nova tentativa em {wait}s", flush=True)
                time.sleep(wait)
                continue
            raise SystemExit(f"Gemini TTS falhou: HTTP {exc.code}: {detail}")

    inline = None
    for part in payload["candidates"][0]["content"]["parts"]:
        inline = part.get("inlineData") or part.get("inline_data")
        if inline:
            break
    if not inline:
        raise SystemExit(f"resposta sem áudio: {json.dumps(payload)[:400]}")
    data = base64.b64decode(inline["data"])
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    raw = CACHE_DIR / f".{key}.raw"
    raw.write_bytes(data)
    mime = inline.get("mimeType") or inline.get("mime_type") or ""
    if data[:4] == b"RIFF":
        source_args = ["-i", str(raw)]
    else:
        rate = re.search(r"rate=(\d+)", mime)
        source_args = ["-f", "s16le", "-ar", rate.group(1) if rate else "24000", "-ac", "1", "-i", str(raw)]
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", *source_args, "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(cached)],
        check=True,
    )
    raw.unlink()
    return cached


def main() -> int:
    narration = json.loads((SCRIPT_OUT / "narracao.json").read_text(encoding="utf-8"))
    scenes = narration["cenas"]
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    GENERATED_DIR.mkdir(parents=True, exist_ok=True)

    timing_scenes = []
    cursor = 0.0

    for scene in scenes:
        number = int(scene["numero"])
        original_sentences = split_sentences(scene["original"])

        recorded = RECORDED_DIR / f"cena-{number:02d}.wav"
        audio_path = VOICE_DIR / f"cena-{number:02d}.wav"
        source = "gemini"

        if recorded.exists():
            source = "recorded"
            normalized = VOICE_DIR / f".recorded-cena-{number:02d}.wav"
            normalize_recorded(recorded, normalized)
            normalized.replace(audio_path)
            audio = read_audio(audio_path)
            bounds = align_recorded(audio_path, original_sentences)
        else:
            spoken = apply_gemini_dictionary(scene["original"])
            print(f"cena {number:02d}: Gemini TTS ({VOICE}) ...", flush=True)
            generated = gemini_tts(spoken)
            audio = trim_silence(read_audio(generated))
            write_audio(audio_path, audio)
            audio = read_audio(audio_path)
            bounds = align_recorded(audio_path, original_sentences)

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
        "voice": f"{TTS_MODEL}/{VOICE}",
        "sentencePauseSeconds": 0,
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
