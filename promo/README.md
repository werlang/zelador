# Vídeo "Como usar o Zelador" — roteiro, voz, música e Remotion

Rodada 1: roteiro citado, dicionário de pronúncia e bateria de vozes TTS locais.
Rodada 2: correções de visual, projeto Remotion e recriação da janela do Zelador.
Rodada 3: narração Kokoro pf_dora, música determinística, 10 cenas, legendas,
capítulos, MP4 final e o portão `npm run check`.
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

## Vídeo Remotion

Projeto em `promo/` com versões exatas no `package.json` e `package-lock.json`:
Remotion 4.0.549, React 19.3.1, TypeScript 5.9.3. As skills oficiais do Remotion
foram instaladas em `.agents/skills/` com:

```bash
cd promo
npx skills add remotion-dev/skills --agent opencode --yes
```

O lock das skills fica em `skills-lock.json`. As regras lidas e seguidas foram
`remotion-best-practices`, `remotion-markup`, `remotion-create`,
`remotion-interactivity`, `remotion-studio`, `remotion-render` e
`remotion-docs`.

- `src/theme/tokens.ts` — paleta literal de `native/App.xaml:12-29`, raios,
  espaçamentos e tamanhos de fonte. Nenhum `#` hexadecimal fora deste arquivo.
- `src/fonts.ts` — Inter via `@fontsource/inter` 5.3.1, empacotada localmente
  (SIL Open Font License 1.1). Substituta aberta do Segoe UI, que não pode ser
  redistribuído.
- `src/components/zelador/` — recriação da janela: cabeçalho, modos, impacto,
  os quatro grupos, cartões, interruptores, campos, banner e rodapé.
- `src/components/WindowStill.tsx` — still 1920×1080 com a janela centralizada.

```bash
cd promo
npm ci
npm run typecheck
npm run studio                 # preview no Remotion Studio
npm run still:window           # gera out/stills/window.png
```

`Tutorial` é a composição principal (1920×1080, 30 fps); a duração vem do
`calculateMetadata` que lê o timing da narração. As seções acima descrevem o
projeto Remotion da rodada 2; a rodada 3 adiciona voz, música, cenas e render.

## Voz, música, cenas e render (rodada 3)

```bash
cd promo
npm ci
npm run typecheck
npm run voice     # cria .venv/baixa modelos, sintetiza cena-NN.wav e timing.json
npm run music     # gera public/music/zelador-music.wav com duck
npm run render    # stills, MP4 Remotion, loudnorm 2 passadas, capítulos
npm run check     # portão com os 8 itens medidos
```

- `voice/synthesize.py` sintetiza **frase a frase** com Kokoro `pf_dora`, a
  partir de `script/out/cena-NN.falado.txt`, com pausa fixa de 0,35 s. A legenda
  usa o texto original de `script/out/cena-NN.txt`. `out/timing.json` tem, por
  cena, áudio + padding declarado (0,5 s + 0,5 s), e por frase início/fim.
  Se existir `voice/recorded/cena-NN.wav`, ele vence o TTS; o alinhamento usa
  timestamps de palavra do faster-whisper e cai para proporção por caracteres.
- `music/generate.py` gera pad + lo-fi determinístico (seed 20261210, 76 BPM),
  com fade e duck calculado pelo timing. A meta é 17 dB RMS abaixo da voz nos
  trechos de fala; o check mede 15–20 dB com as trilhas separadas.
- `src/video/Tutorial.tsx` monta as 10 cenas com `Sequence` e áudio por cena;
  `src/video/timing.ts` lê `src/generated/timing.json`; `calculateMetadata` fixa
  a duração total a partir do timing (7375 frames = 245,83 s).
- Legendas queimadas por padrão (prop `captions`, default `true`), com o texto
  original, 1–2 linhas e contraste AA. O `.srt` sai de `scripts/srt.mjs`.
- Capítulos: `scripts/chapters.mjs` grava `out/chapters.txt`; o render injeta os
  capítulos no MP4 e o check confere um por cena.
- `scripts/render.mjs` gera os 10 stills (`out/stills/cena-NN.png`), renderiza o
  vídeo, aplica `loudnorm` em duas passadas (`I=-16`, `TP=-1.5`) e copia o vídeo
  sem recodificar, com `+faststart`.
- `scripts/check.mjs` verifica os 8 itens da rodada e imprime cada valor medido;
  `scripts/check_audio.py` mede WER do áudio do MP4 e a diferença voz−música.

Saída final: `out/zelador-como-usar.mp4`, `out/zelador-como-usar.srt`,
`out/stills/cena-01..10.png` e `out/timing.json`.
