# Vídeo "Como usar o Zelador" — roteiro, voz, música e Remotion

Rodada 1: roteiro citado, dicionário de pronúncia e bateria de vozes TTS locais.
Rodada 2: correções de visual, projeto Remotion e recriação da janela do Zelador.
Rodada 3: música determinística, cenas, legendas, capítulos, MP4 final e o
portão `npm run check`.
Versão atual: roteiro de 7 cenas (~2:50) que explica **para que serve** cada
recurso, narração com **Gemini 3.8 Flash TTS** (voz `Sulafat`) e trilha em Ré
maior. O vídeo em si não é gerado por IA: tudo é desenhado em código (Remotion).
A transcrição de conferência (faster-whisper) roda na máquina.

## Guia por capítulos

A composição `Guia` combina a apresentação, a montagem do pendrive e quatro
blocos sobre os 12 controles liga/desliga. Termina com uma demonstração de
preparo e coleta. As telas ampliadas são ilustrações das opções.

Em `promo/`, com o ambiente Python, os WAVs do tutorial e a mixagem de música
da seção “Voz, música, cenas e render” preparados, rode:

```bash
npm run guide:voice  # Gemini TTS para os quatro blocos novos, com cache local
npm run typecheck
npm run guide
```

A primeira etapa usa a mesma chave e voz de `npm run voice`. Se os arquivos
`public/voice/guia-1.wav` a `guia-4.wav` já estiverem prontos, pule essa etapa.
O render grava `out/zelador-guia.mp4` com capítulos navegáveis em players
compatíveis. Para o YouTube, cole `out/zelador-capitulos.txt` na descrição.

### Como ajustar uma explicação

1. Edite as frases em `script/guia.json`. O campo `start` marca o início do
   capítulo no vídeo. Os valores em `cues` indicam o início de cada legenda
   em segundos no WAV original do capítulo, antes do ajuste de velocidade.
2. Rode `npm run guide:voice` depois de alterar o texto. Confira os tempos
   das falas e ajuste os exemplos correspondentes em `src/video/Guide.tsx`.
   Os valores de `at` usam a mesma referência de `cues`.
3. Rode `node scripts/guia.mjs --prepare` para gerar o áudio com o ritmo
   ajustado e verificar se cada fala cabe no capítulo. Confira a composição
   em `npm run studio`. O comando `npm run guide` também faz essa preparação
   e confere os títulos e os tempos do MP4 final com o FFprobe.

A abertura e a demonstração são compartilhadas com `Apresentacao`. Ao alterar
a duração desses trechos, ajuste também as marcas de capítulo e o fim do guia.

## Apresentação curta do Zelador

A composição `Apresentacao` mostra uma prova de PHP do preparo à coleta em
1 min 18,5 s. As janelas são recriações e os registros são exemplos. O tutorial
completo continua disponível na composição `Tutorial`.

Com as dependências instaladas e os WAVs do tutorial em `public/voice/` e
`public/music/zelador-music-mix.wav`, execute em `promo/`:

```bash
npm run typecheck
npm run presentation
```

O resultado é `out/zelador-apresentacao.mp4` em 1080p a 30 fps, com legendas
incorporadas à imagem. Se os áudios ainda não existirem, siga a seção
“Voz, música, cenas e render” abaixo. Para gerar apenas a mixagem após
`npm run music`, execute `.venv/bin/python music/mix.py`.

Os cortes e as legendas em `src/video/Presentation.tsx` seguem as pausas da
narração Sulafat original. Se gerar outra voz ou gravação, confira os tempos
de `cuts`, `subtitles` e `shots` no Studio antes de renderizar.

## Roteiro e texto falado

- `script/roteiro.md` — roteiro pt-BR em 7 cenas. Cada afirmação factual cita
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

## Voz, música, cenas e render (rodadas 3 e 4)

Pré-requisitos: Node.js (npm), Python 3.11 em `/opt/homebrew/bin/python3.11`
ou `python3.11`, e `ffmpeg` no `PATH`. O pipeline foi executado no macOS arm64.
`npm run voice` precisa de `GEMINI_API_KEY` no ambiente (só na primeira vez:
as respostas ficam em cache em `voice/cache/`, ignorado pelo Git). O primeiro
render baixa o browser do Remotion.

```bash
cd promo
npm ci
npm run typecheck
npm run voice     # cria .venv/baixa modelos, sintetiza cena-NN.wav e timing.json
npm run music     # gera a trilha base (seed + timing, sem voz)
npm run music:bless # assina music/expected.json após mudar o roteiro
npm run render    # stills, MP4 Remotion, loudnorm 2 passadas, capítulos
npm run check     # portão com os 9 itens medidos
```

- `voice/synthesize.py` faz **uma chamada ao Gemini TTS por cena**
  (`gemini-3.8-flash-tts`, voz `Sulafat`, estilo em `STYLE`; troque com
  `ZELADOR_TTS_VOICE`, `ZELADOR_TTS_STYLE` ou `ZELADOR_TTS_MODEL`). O texto
  enviado é o original da cena com o dicionário curto
  `script/pronuncia-gemini.json` (o `pronuncia.json` é do Kokoro e só vale para
  a bateria de vozes). O cache usa sha256(modelo + voz + estilo + texto).
  Os tempos de frase vêm de timestamps de palavra do faster-whisper: cada frase
  recebe um bloco contíguo de palavras, proporcional ao número de palavras do
  roteiro, então as legendas não se sobrepõem. `out/timing.json` tem, por cena,
  áudio + padding (0,5 s + 0,5 s) e, por frase, início/fim.
  Se existir `voice/recorded/cena-NN.wav`, ele vence o TTS.
- `music/generate.py` gera a trilha BASE: Ré maior, leve (pad, piano elétrico em
  arpejo, baixo e bateria suave), determinística (seed 20261210, 92 BPM), duck fixo de 17 dB pelo timing. Ele **não lê WAVs de voz**.
  `music/mix.py` aplica o nível relativo à voz na mixagem (17 dB RMS abaixo da
  voz nos trechos de fala); é essa mixagem que o vídeo usa. O check mede 15–20 dB.
- `music/expected.json` é versionado e assinado por `npm run music:bless` com
  seed, SHA-256 do `timing.json` e md5 da trilha base. `npm run music` nunca
  reescreve esse arquivo; o item 8 gera duas vezes em pasta temporária, compara
  com o expected e manda rodar `music:bless` se o timing mudou.
- `src/video/Tutorial.tsx` monta as 7 cenas com `Sequence` (os arquivos
  `Scene*.tsx` mantêm os nomes do roteiro antigo; o mapa está em `SCENES`) e áudio por cena;
  `src/video/timing.ts` lê `src/generated/timing.json`; `calculateMetadata` fixa
  a duração total a partir do timing (5115 frames = 170,5 s).
- Legendas queimadas por padrão (prop `captions`, default `true`), com o texto
  original, 1–2 linhas e contraste AA. O `.srt` sai de `scripts/srt.mjs`.
- Capítulos: `scripts/chapters.mjs` grava `out/chapters.txt`; o render injeta os
  capítulos no MP4 e o check confere um por cena.
- `scripts/render.mjs` gera um still por cena (`out/stills/cena-NN.png`), renderiza o
  vídeo com CRF 18, aplica `loudnorm` em duas passadas (`I=-16`, `TP=-2.0`) e
  copia o vídeo sem recodificar, com `+faststart`.
- `scripts/check.mjs` verifica os 9 itens da rodada e imprime cada valor medido;
  `scripts/check_audio.py` mede WER do áudio do MP4 e a diferença voz−música.
- `src/video/anchors.json` liga cada frase a um elemento visual. `scripts/anchors.mjs`
  resolve os tempos no `timing.json` e grava `out/anchors.json`; o item 9 do
  check exige ao menos uma âncora por cena dentro de ±0,3 s e 3 stills
  `out/stills/anchor-*.png`.
- `src/theme/tokens.ts` reserva 150 px de zona segura para a legenda. Nas cenas
  com a janela, ela ocupa a área acima dela com margem superior de 32 px.
- Consoles e cartões de navegador usam a barra `WindowsTitleBar` (título à
  esquerda, minimizar/maximizar/fechar à direita), sem as bolinhas do macOS.

## Regravar a voz

1. Grave o áudio de uma cena inteira em `voice/recorded/cena-NN.wav` (NN = 01..07).
   Qualquer formato que o `ffmpeg` leia serve (WAV, AIFF, MP3, M4A); o script
   converte para 24 kHz mono PCM16.
2. Rode `npm run voice`. A gravação vence o TTS daquela cena.
3. A legenda continua sendo o **texto original** do roteiro. Os tempos das
   frases vêm dos timestamps de palavra do faster-whisper; se a transcrição não
   produzir palavras, o script distribui as frases proporcionalmente ao número
   de caracteres. Revise `out/timing.json` e o `.srt` depois de trocar a voz.
4. Rode `npm run music && npm run render && npm run check` para atualizar
   duck, vídeo, capítulos e o portão.

## Licenças e trade-offs

- **Gemini 3.8 Flash TTS** (Google): serviço pago por uso; o texto do roteiro
  é enviado à API do Google. Áudio gerado com a chave do autor.
- **Kokoro-82M** (só na bateria de vozes): Apache-2.0; card `hexgrad/Kokoro-82M`.
- **Inter**: SIL Open Font License 1.1, via `@fontsource/inter`; os `.woff2`
  ficam empacotados no bundle.
- **Música**: gerada por código em `music/generate.py` (seed 20261210), sem
  samples ou faixas externas.
- **Remotion**: gratuito para pessoas físicas e empresas de até 3 pessoas, com
  uso comercial ilimitado. Acima disso, é necessária licença de empresa:
  Automators a US$ 0,01 por render (US$ 10 por 1.000, mínimo de US$ 100/mês) ou
  Creators a US$ 25/mês por assento; Enterprise a partir de US$ 500/mês.
  Fontes: <https://www.remotion.dev/docs/license/pricing.md> e
  <https://www.remotion.dev/docs/license.md>.
- **Node só em `promo/`**: o produto continua sendo PowerShell/batch sem Node.
  `promo/` é ferramenta de marketing, não entra no `RUNTIME_FILES` nem no `.zip`
  do pendrive. O custo é manter um segundo ecossistema (npm/Remotion/Python)
  separado do runtime Windows.

Saída final: `out/zelador-como-usar.mp4`, `out/zelador-como-usar.srt`,
`out/stills/cena-01..10.png` e `out/timing.json`.
