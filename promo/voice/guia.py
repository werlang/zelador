"""Gera apenas as falas novas do guia, preservando os WAVs do tutorial."""
import json
from synthesize import PROMO, VOICE_DIR, gemini_tts, read_audio, trim_silence, write_audio


def main():
    guide = json.loads((PROMO / "script/guia.json").read_text(encoding="utf-8"))
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    for chapter in guide["chapters"]:
        if "voice" not in chapter:
            continue
        print(chapter["title"], flush=True)
        source = gemini_tts(" ".join(chapter["lines"]))
        write_audio(VOICE_DIR / f"{chapter['voice']}.wav", trim_silence(read_audio(source)))


if __name__ == "__main__":
    main()
