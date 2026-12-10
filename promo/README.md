# Vídeo "Como usar o Zelador" — artefatos do roteiro e da voz

Rodada 1: roteiro citado, dicionário de pronúncia e bateria de vozes TTS locais.
Nada aqui é gerado por IA na nuvem: TTS e transcrição rodam na máquina.

## Roteiro e texto falado

- `script/roteiro.md` — roteiro pt-BR em 10 cenas. Cada afirmação factual cita
  `arquivo:linha` do repositório; os textos de interface vêm de `native/App.xaml`.
- `script/pronuncia.json` — dicionário `{ "original": "falado" }`.
  Casamento por **palavra inteira**, sem diferenciar maiúsculas/minúsculas
  (Unicode): a chave só casa quando os caracteres vizinhos não são letra,
  número nem `_`. Uma única passada, da chave mais longa para a mais curta.
- `script/falado.mjs` — extrai a narração de cada cena, remove as citações
  `(arquivo:linha)` e aplica o dicionário.

```bash
cd promo
node script/falado.mjs
```

Saídas (ignoradas pelo git):

- `script/out/cena-NN.txt` — narração original, sem citações (é a legenda).
- `script/out/cena-NN.falado.txt` — texto com o dicionário aplicado (é o TTS).
- `script/out/narracao.json` — cenas, textos e contagem de palavras.

A contagem de palavras faladas usa o texto original, separado por espaços.

## Bateria de vozes

`voice/bench/run_bench.py` sintetiza o **mesmo parágrafo** (cena 06, 90 palavras
no original e 92 no texto falado, já com o dicionário aplicado) em todos os
motores, transcreve cada WAV com faster-whisper `small` (`language=pt`) e
calcula WER contra o texto original sem dicionário.

Normalização do WER: minúsculas; acentos removidos (NFKD/Mn); todo caractere
fora de `a-z0-9` vira espaço; comparação por palavras.
`WER = (S + D + I) / N`. As expansões do dicionário (ex.: `JSON` → `jota-sôn`)
aumentam o WER absoluto de todas as vozes; a comparação relativa é o que vale.
O script documenta a regra no topo e grava `results.md` + `results.json`.

```bash
cd promo
/opt/homebrew/bin/python3.11 -m venv .venv
.venv/bin/pip install -r voice/requirements.txt
.venv/bin/python voice/bench/run_bench.py            # reaproveita WAVs existentes
.venv/bin/python voice/bench/run_bench.py --force    # re-sintetiza tudo
```

Modelos baixados (ficam fora do git):

- Kokoro-82M: `promo/.cache/huggingface` (Apache-2.0).
- Piper pt_BR: `voice/models/piper` — faber/cadu/jeff (CC0) e edresson (CC BY 4.0).
- faster-whisper small: `voice/models/whisper`.

Nenhum texto é enviado a serviço de TTS ou transcrição na nuvem; só o download
dos modelos usa a rede.
