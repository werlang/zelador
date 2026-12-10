# Bateria de vozes TTS — Zelador

Parágrafo: **cena 06** (`script/out/cena-06.txt`), 92 palavras faladas.
Gerado por `voice/bench/run_bench.py`; transcrição local com faster-whisper `small`, `language=pt`.

| voz | motor | WER | duração | licença |
|-----|-------|-----|---------|---------|
| pf_dora | kokoro | 2.2% | 29.4s | Apache-2.0 |
| pm_alex | kokoro | 2.2% | 29.2s | Apache-2.0 |
| pm_santa | kokoro | 3.3% | 29.1s | Apache-2.0 |
| pt_BR-faber-medium | piper | 5.6% | 28.6s | CC0 |
| pt_BR-cadu-medium | piper | 8.9% | 30.2s | CC0 |
| Luciana (Portuguese (Brazil)) | say | 8.9% | 35.9s | Apple macOS system voice (não redistribuível) |
| Reed (Portuguese (Brazil)) | say | 8.9% | 34.1s | Apple macOS system voice (não redistribuível) |
| Rocko (Portuguese (Brazil)) | say | 8.9% | 34.1s | Apple macOS system voice (não redistribuível) |
| pt_BR-jeff-medium | piper | 10.0% | 31.9s | CC0 |
| Grandpa (Portuguese (Brazil)) | say | 10.0% | 34.1s | Apple macOS system voice (não redistribuível) |
| Shelley (Portuguese (Brazil)) | say | 11.1% | 34.1s | Apple macOS system voice (não redistribuível) |
| Eddy (Portuguese (Brazil)) | say | 12.2% | 34.1s | Apple macOS system voice (não redistribuível) |
| pt_BR-edresson-low | piper | 13.3% | 39.6s | CC BY 4.0 |
| Grandma (Portuguese (Brazil)) | say | 13.3% | 34.1s | Apple macOS system voice (não redistribuível) |
| Flo (Portuguese (Brazil)) | say | 16.7% | 34.1s | Apple macOS system voice (não redistribuível) |
| Sandy (Portuguese (Brazil)) | say | 30.0% | 34.1s | Apple macOS system voice (não redistribuível) |

## Normalização e métrica

WER contra o texto **original** (sem dicionário): minúsculas, acentos removidos (NFKD/Mn), todo caractere fora de `a-z0-9` vira espaço, comparação por palavras. `WER = (S + D + I) / N`. As expansões do dicionário (ex.: `JSON` → `jota-sôn`) aumentam o WER absoluto de todas as vozes; a comparação relativa é o que vale.

## Licenças e fontes

- Kokoro: Apache-2.0 — hexgrad/Kokoro-82M (modelo e voices/*.pt).
- Piper pt_BR-faber-medium: CC0 — rhasspy/piper-voices MODEL_CARD (dataset OHF-Voice/voice-datasets).
- Piper pt_BR-cadu-medium: CC0 — rhasspy/piper-voices MODEL_CARD (dataset OHF-Voice/voice-datasets).
- Piper pt_BR-edresson-low: CC BY 4.0 — rhasspy/piper-voices MODEL_CARD (dataset Edresson/TTS-Portuguese-Corpus).
- Piper pt_BR-jeff-medium: CC0 — rhasspy/piper-voices MODEL_CARD (dataset OHF-Voice/voice-datasets).
- macOS `say`: vozes do sistema Apple; uso local no macOS, não redistribuíveis.

## Texto falado usado (dicionário aplicado)

> Durante a prova, o monitor roda em segundo plano e registra em jota-sôn quando um programa monitorado abre ou fecha e quando um dispositivo externo é conectado. O relatório fica em local app data e é exportado para a pasta do projeto no pêndraive. O corte de internet vale para o usuário do uíndous logado e para programas que obedecem ao próksi e às políticas do crome e do édge. Ele não bloqueia faierfócs com próksi próprio, sóquetes diretos, outros perfis nem o celular; para isso, o isolamento precisa ser na rede.

## Texto original de referência

> Durante a prova, o monitor roda em segundo plano e registra em JSON quando um programa monitorado abre ou fecha e quando um dispositivo externo é conectado. O relatório fica em %LOCALAPPDATA% e é exportado para a pasta do projeto no pendrive. O corte de internet vale para o usuário do Windows logado e para programas que obedecem ao proxy e às políticas do Chrome e do Edge. Ele não bloqueia Firefox com proxy próprio, sockets diretos, outros perfis nem o celular; para isso, o isolamento precisa ser na rede.

Tempo total da bateria: 96.5s.

## Leitura da regra de escolha

Menor WER: **pf_dora** (kokoro, 2.2%). Empate de até 2 pontos: **pf_dora** (kokoro), aplicando a prioridade Kokoro > Piper > say. O supervisor decide a voz final.
