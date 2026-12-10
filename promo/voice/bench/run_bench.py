#!/usr/bin/env python3
"""
Bateria de vozes TTS locais do vídeo do Zelador.

Para cada motor/voz:
  1. sintetiza o MESMO parágrafo (cena 06, já com o dicionário de pronúncia aplicado);
  2. grava um WAV em voice/bench/wav/;
  3. transcreve o WAV com faster-whisper (modelo small, language=pt);
  4. calcula o WER contra o texto ORIGINAL da cena (sem o dicionário).

Normalização do WER (aplicada aos dois lados):
  - minúsculas;
  - acentos removidos (Unicode NFKD, categorias Mn descartadas);
  - todo caractere que não seja letra a-z ou dígito 0-9 vira espaço
    (pontuação, %, barras e hífens separam palavras);
  - espaços colapsados; a comparação é por palavras.
WER = (substituições + inserções + exclusões) / palavras da referência.
As substituições do dicionário expandem alguns termos (ex.: "JSON" -> "jota-sôn"),
então o WER absoluto inclui esse custo de propósito; todos os motores leem o
mesmo texto falado, o que preserva a comparação entre vozes.

Uso (a partir de promo/):
  .venv/bin/python voice/bench/run_bench.py
  .venv/bin/python voice/bench/run_bench.py --force   # re-sintetiza todos os WAVs

Saídas: voice/bench/results.md, voice/bench/results.json, voice/bench/wav/*.wav
Modelos baixados: promo/.cache/huggingface (Kokoro), voice/models/piper (Piper),
voice/models/whisper (faster-whisper). Nada sai para a nuvem além do download.
"""

from __future__ import annotations

import argparse
import gc
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import wave
from dataclasses import dataclass, field
from pathlib import Path

PROMO = Path(__file__).resolve().parents[2]
BENCH = PROMO / "voice" / "bench"
WAV_DIR = BENCH / "wav"
MODELS = PROMO / "voice" / "models"
PIPER_DIR = MODELS / "piper"
WHISPER_DIR = MODELS / "whisper"
HF_HOME = PROMO / ".cache" / "huggingface"

os.environ.setdefault("HF_HOME", str(HF_HOME))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

SCENE = "06"
ORIGINAL_PATH = PROMO / "script" / "out" / f"cena-{SCENE}.txt"
SPOKEN_PATH = PROMO / "script" / "out" / f"cena-{SCENE}.falado.txt"

PIPER_VOICES = {
    "pt_BR-faber-medium": {
        "quality": "medium",
        "license": "CC0",
        "license_source": "rhasspy/piper-voices MODEL_CARD (dataset OHF-Voice/voice-datasets)",
    },
    "pt_BR-cadu-medium": {
        "quality": "medium",
        "license": "CC0",
        "license_source": "rhasspy/piper-voices MODEL_CARD (dataset OHF-Voice/voice-datasets)",
    },
    "pt_BR-edresson-low": {
        "quality": "low",
        "license": "CC BY 4.0",
        "license_source": "rhasspy/piper-voices MODEL_CARD (dataset Edresson/TTS-Portuguese-Corpus)",
    },
    "pt_BR-jeff-medium": {
        "quality": "medium",
        "license": "CC0",
        "license_source": "rhasspy/piper-voices MODEL_CARD (dataset OHF-Voice/voice-datasets)",
    },
}

KOKORO_VOICES = ["pf_dora", "pm_alex", "pm_santa"]
KOKORO_LICENSE = "Apache-2.0"
KOKORO_SOURCE = "hexgrad/Kokoro-82M (modelo e voices/*.pt)"

ENGINE_PRIORITY = {"kokoro": 0, "piper": 1, "say": 2}


@dataclass
class Row:
    engine: str
    voice: str
    wav: Path | None = None
    duration_s: float | None = None
    transcript: str = ""
    wer: float | None = None
    license: str = ""
    license_source: str = ""
    model_source: str = ""
    error: str = ""
    extra: dict = field(default_factory=dict)


def load_texts() -> tuple[str, str]:
    if not ORIGINAL_PATH.exists() or not SPOKEN_PATH.exists():
        raise SystemExit(
            "Rode primeiro `node script/falado.mjs` em promo/ "
            f"(faltando {ORIGINAL_PATH.name} ou {SPOKEN_PATH.name})."
        )
    return (
        ORIGINAL_PATH.read_text(encoding="utf-8").strip(),
        SPOKEN_PATH.read_text(encoding="utf-8").strip(),
    )


def slug(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^A-Za-z0-9]+", "-", text).strip("-").lower()


def normalize_words(text: str) -> list[str]:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return text.split()


def edit_distance(reference: list[str], hypothesis: list[str]) -> int:
    previous = list(range(len(hypothesis) + 1))
    for i, ref_word in enumerate(reference, start=1):
        current = [i]
        for j, hyp_word in enumerate(hypothesis, start=1):
            cost = 0 if ref_word == hyp_word else 1
            current.append(
                min(
                    previous[j] + 1,          # exclusão
                    current[j - 1] + 1,       # inserção
                    previous[j - 1] + cost,   # substituição / acerto
                )
            )
        previous = current
    return previous[-1]


def wer(reference: str, hypothesis: str) -> float:
    ref = normalize_words(reference)
    hyp = normalize_words(hypothesis)
    if not ref:
        return 0.0
    return edit_distance(ref, hyp) / len(ref)


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as handle:
        return handle.getnframes() / float(handle.getframerate())


def download(url: str, destination: Path) -> None:
    if destination.exists() and destination.stat().st_size > 0:
        return
    destination.parent.mkdir(parents=True, exist_ok=True)
    print(f"  baixando {destination.name} ...", flush=True)
    from urllib.request import urlopen

    temporary = destination.with_suffix(destination.suffix + ".part")
    with urlopen(url, timeout=180) as response, temporary.open("wb") as target:
        target.write(response.read())
    temporary.replace(destination)


def ensure_piper_model(voice: str) -> Path:
    family, quality = voice.split("-", 1)[1].rsplit("-", 1)
    base = f"https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/{family}/{quality}"
    folder = PIPER_DIR / voice
    onnx = folder / f"{voice}.onnx"
    config = folder / f"{voice}.onnx.json"
    download(f"{base}/{voice}.onnx", onnx)
    download(f"{base}/{voice}.onnx.json", config)
    return onnx


def synthesize_kokoro(text: str, voice: str, out: Path, pipeline) -> None:
    import numpy as np
    import soundfile as sf

    chunks = [result.audio.detach().cpu().numpy().reshape(-1) for result in pipeline(text, voice=voice, speed=1.0)]
    if not chunks:
        raise RuntimeError("Kokoro não gerou áudio")
    audio = np.concatenate(chunks)
    sf.write(out, audio, 24000)


def synthesize_piper(text: str, voice: str, out: Path) -> None:
    from piper import PiperVoice

    model = ensure_piper_model(voice)
    gui = PiperVoice.load(model)
    with wave.open(str(out), "wb") as handle:
        gui.synthesize_wav(text, handle)


def synthesize_say(text: str, voice: str, out: Path) -> None:
    subprocess.run(
        ["say", "-v", voice, "-o", str(out), "--data-format=LEI16@22050", text],
        check=True,
        capture_output=True,
        text=True,
    )


def say_pt_voices() -> list[str]:
    output = subprocess.run(["say", "-v", "?"], check=True, capture_output=True, text=True).stdout
    voices: list[str] = []
    for line in output.splitlines():
        if "pt_BR" not in line:
            continue
        name = line.split("pt_BR", 1)[0].strip()
        if name and name not in voices:
            voices.append(name)
    return voices


def transcribe_all(paths: list[Path]) -> dict[Path, tuple[str, str]]:
    """Transcreve uma vez por arquivo e devolve (texto, erro)."""
    from faster_whisper import WhisperModel

    print("Carregando faster-whisper small (CPU, int8) ...", flush=True)
    model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(WHISPER_DIR))
    results: dict[Path, tuple[str, str]] = {}
    for index, path in enumerate(paths, start=1):
        print(f"  transcrevendo {index}/{len(paths)}: {path.name} ...", flush=True)
        try:
            segments, _info = model.transcribe(str(path), language="pt", beam_size=5, vad_filter=False)
            results[path] = (" ".join(segment.text.strip() for segment in segments).strip(), "")
        except Exception as exc:  # noqa: BLE001 - o erro exato precisa ir para o relatório
            results[path] = ("", f"{type(exc).__name__}: {exc}")
    return results


def write_markdown(rows: list[Row], reference: str, spoken: str, total_time: float) -> None:
    ranked = sorted(
        (row for row in rows if row.wer is not None),
        key=lambda row: (row.wer, ENGINE_PRIORITY.get(row.engine, 9), row.voice),
    )
    ordered = ranked + [row for row in rows if row.wer is None]

    lines = [
        "# Bateria de vozes TTS — Zelador",
        "",
        f"Parágrafo: **cena {SCENE}** (`script/out/cena-{SCENE}.txt`), {len(spoken.split())} palavras faladas.",
        "Gerado por `voice/bench/run_bench.py`; transcrição local com faster-whisper `small`, `language=pt`.",
        "",
        "| voz | motor | WER | duração | licença |",
        "|-----|-------|-----|---------|---------|",
    ]
    for row in ordered:
        wer_text = "—" if row.wer is None else f"{row.wer * 100:.1f}%"
        duration = "—" if row.duration_s is None else f"{row.duration_s:.1f}s"
        license_text = row.license or "—"
        lines.append(f"| {row.voice} | {row.engine} | {wer_text} | {duration} | {license_text} |")

    lines += [
        "",
        "## Normalização e métrica",
        "",
        "WER contra o texto **original** (sem dicionário): minúsculas, acentos removidos (NFKD/Mn), "
        "todo caractere fora de `a-z0-9` vira espaço, comparação por palavras. "
        "`WER = (S + D + I) / N`. As expansões do dicionário (ex.: `JSON` → `jota-sôn`) "
        "aumentam o WER absoluto de todas as vozes; a comparação relativa é o que vale.",
        "",
        "## Licenças e fontes",
        "",
        f"- Kokoro: {KOKORO_LICENSE} — {KOKORO_SOURCE}.",
    ]
    for voice, meta in PIPER_VOICES.items():
        lines.append(f"- Piper {voice}: {meta['license']} — {meta['license_source']}.")
    lines.append("- macOS `say`: vozes do sistema Apple; uso local no macOS, não redistribuíveis.")
    lines += [
        "",
        "## Texto falado usado (dicionário aplicado)",
        "",
        f"> {spoken}",
        "",
        "## Texto original de referência",
        "",
        f"> {reference}",
        "",
        f"Tempo total da bateria: {total_time:.1f}s.",
    ]

    if rows and any(row.error for row in rows):
        lines += ["", "## Erros", ""]
        for row in rows:
            if row.error:
                lines.append(f"- {row.engine}/{row.voice}: `{row.error}`")

    if ranked:
        best = ranked[0]
        within = [row for row in ranked if row.wer <= best.wer + 0.02]
        chosen = min(within, key=lambda row: (ENGINE_PRIORITY.get(row.engine, 9), row.wer))
        lines += [
            "",
            "## Leitura da regra de escolha",
            "",
            f"Menor WER: **{best.voice}** ({best.engine}, {best.wer * 100:.1f}%). "
            f"Empate de até 2 pontos: **{chosen.voice}** ({chosen.engine}), "
            "aplicando a prioridade Kokoro > Piper > say. O supervisor decide a voz final.",
        ]

    (BENCH / "results.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Bateria de vozes TTS locais do Zelador")
    parser.add_argument("--force", action="store_true", help="re-sintetiza todos os WAVs")
    args = parser.parse_args()

    WAV_DIR.mkdir(parents=True, exist_ok=True)
    BENCH.mkdir(parents=True, exist_ok=True)
    MODELS.mkdir(parents=True, exist_ok=True)

    reference, spoken = load_texts()
    print(f"Parágrafo: {len(spoken.split())} palavras faladas (cena {SCENE})")
    started = time.time()
    rows: list[Row] = []

    # Kokoro: um pipeline, três vozes. Só carrega se algum WAV precisar ser gerado.
    print("Kokoro ...", flush=True)
    kokoro_pipeline = None
    kokoro_error = ""
    kokoro_needed = args.force or any(not (WAV_DIR / f"kokoro-{voice}.wav").exists() for voice in KOKORO_VOICES)
    if kokoro_needed:
        try:
            from kokoro import KPipeline

            kokoro_pipeline = KPipeline(lang_code="p", repo_id="hexgrad/Kokoro-82M")
        except Exception as exc:  # noqa: BLE001
            kokoro_error = f"{type(exc).__name__}: {exc}"
            print(f"  FALHOU: {kokoro_error}", flush=True)

    for voice in KOKORO_VOICES:
        row = Row(
            engine="kokoro",
            voice=voice,
            license=KOKORO_LICENSE,
            license_source=KOKORO_SOURCE,
            model_source=KOKORO_SOURCE,
        )
        rows.append(row)
        if kokoro_error:
            row.error = kokoro_error
            continue
        row.wav = WAV_DIR / f"kokoro-{voice}.wav"
        try:
            if args.force or not row.wav.exists():
                print(f"  sintetizando {voice} ...", flush=True)
                synthesize_kokoro(spoken, voice, row.wav, kokoro_pipeline)
            row.duration_s = wav_duration(row.wav)
        except Exception as exc:  # noqa: BLE001
            row.error = f"{type(exc).__name__}: {exc}"
            print(f"  FALHOU {voice}: {row.error}", flush=True)

    # Libera o pipeline antes de carregar o faster-whisper (menos pressão de memória).
    del kokoro_pipeline
    kokoro_pipeline = None
    gc.collect()

    # Piper.
    print("Piper ...", flush=True)
    for voice, meta in PIPER_VOICES.items():
        row = Row(
            engine="piper",
            voice=voice,
            license=meta["license"],
            license_source=meta["license_source"],
            model_source="rhasspy/piper-voices",
        )
        rows.append(row)
        row.wav = WAV_DIR / f"piper-{voice}.wav"
        try:
            if args.force or not row.wav.exists():
                print(f"  sintetizando {voice} ...", flush=True)
                synthesize_piper(spoken, voice, row.wav)
            row.duration_s = wav_duration(row.wav)
        except Exception as exc:  # noqa: BLE001
            row.error = f"{type(exc).__name__}: {exc}"
            print(f"  FALHOU {voice}: {row.error}", flush=True)

    # macOS say: todas as vozes pt_BR instaladas.
    print("macOS say ...", flush=True)
    try:
        say_voices = say_pt_voices()
    except Exception as exc:  # noqa: BLE001
        say_voices = []
        print(f"  FALHOU ao listar vozes: {type(exc).__name__}: {exc}", flush=True)
    for voice in say_voices:
        row = Row(
            engine="say",
            voice=voice,
            license="Apple macOS system voice (não redistribuível)",
            license_source="say -v '?' (macOS)",
            model_source="macOS system",
        )
        rows.append(row)
        row.wav = WAV_DIR / f"say-{slug(voice)}.wav"
        try:
            if args.force or not row.wav.exists():
                print(f"  sintetizando {voice} ...", flush=True)
                synthesize_say(spoken, voice, row.wav)
            row.duration_s = wav_duration(row.wav)
        except Exception as exc:  # noqa: BLE001
            row.error = f"{type(exc).__name__}: {exc}"
            print(f"  FALHOU {voice}: {row.error}", flush=True)

    # Uma única transcrição para todos os WAVs que foram gerados.
    pending = [row.wav for row in rows if row.wav and row.wav.exists() and not row.error]
    gc.collect()
    transcripts = transcribe_all(pending)
    for row in rows:
        if row.wav and row.wav in transcripts:
            row.transcript, row.error = transcripts[row.wav]
            if not row.error:
                row.wer = wer(reference, row.transcript)

    total_time = time.time() - started
    write_markdown(rows, reference, spoken, total_time)

    payload = {
        "generatedBy": "voice/bench/run_bench.py",
        "paragraph": {
            "scene": SCENE,
            "source": f"script/out/cena-{SCENE}.txt",
            "original": reference,
            "spoken": spoken,
            "spokenWords": len(spoken.split()),
        },
        "normalization": "minúsculas; NFKD sem acentos; fora de a-z0-9 vira espaço; comparação por palavras",
        "werFormula": "(substituições + exclusões + inserções) / palavras da referência",
        "transcriber": "faster-whisper small, language=pt, CPU int8",
        "totalSeconds": round(total_time, 1),
        "voices": [
            {
                "engine": row.engine,
                "voice": row.voice,
                "wer": None if row.wer is None else round(row.wer, 4),
                "durationSeconds": None if row.duration_s is None else round(row.duration_s, 2),
                "license": row.license,
                "licenseSource": row.license_source,
                "modelSource": row.model_source,
                "wav": None if row.wav is None else str(row.wav.relative_to(PROMO)),
                "transcript": row.transcript,
                "error": row.error,
            }
            for row in rows
        ],
    }
    (BENCH / "results.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("")
    for row in sorted((row for row in rows if row.wer is not None), key=lambda row: row.wer):
        print(f"  {row.engine:7s} {row.voice:35s} WER {row.wer * 100:5.1f}%  {row.duration_s:5.1f}s")
    for row in rows:
        if row.error:
            print(f"  ERRO {row.engine}/{row.voice}: {row.error}")
    print(f"\nResultados: {BENCH / 'results.md'} e {BENCH / 'results.json'}")
    print(f"Tempo total: {total_time:.1f}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
