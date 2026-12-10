# Roteiro — Como usar o Zelador

Vídeo tutorial em pt-BR para professores de laboratório.
Duração alvo: 2:00–3:00. Toda afirmação factual cita `arquivo:linha` do repositório.
A narração explica **para que serve** cada recurso; o texto que a interface já mostra não é lido em voz alta.
O texto falado de cada cena é extraído por `node script/falado.mjs`; as citações não são faladas.

## Cena 01 — Por que o Zelador

**Narração:**

> Preparar o laboratório para uma prova é sempre igual: limpar as máquinas, copiar a prova, subir o banco e, no fim, recolher tudo. (README.md:15-22)
> O Zelador faz esse trabalho em poucos cliques. (README.md:3)
> E roda direto do pendrive, sem instalar nada. (README.md:120)

**Visual:** abertura com o nome Zelador; a janela do aplicativo; um pendrive.

## Cena 02 — Monte o pendrive

**Narração:**

> Baixe o Zelador na página de Releases do GitHub e extraia numa pasta do pendrive. (README.md:30-31)
> A pasta da prova fica separada, na raiz do pendrive. (README.md:32) (bin/setup_session.bat:161-162)
> Se a prova usa banco de dados, deixe o arquivo .sql dentro dela. (README.md:50-52)
> Pronto: agora é só abrir o Zelador.exe. (README.md:33)

**Visual:** página de Releases com `Zelador-v0.3.3.zip`; árvore do pendrive com a pasta `Zelador\` (que contém `Zelador.exe`, `bin\` e `config\`) e, ao lado dela na raiz, `prova-php-01\` com `index.php` e `banco.sql`.

## Cena 03 — Ligue só o que a prova precisa

**Narração:**

> Cada opção resolve um problema de dia de prova. (README.md:5)
> A limpeza garante que ninguém ache arquivos da turma anterior, e só toca nas pastas que você listou. (README.md:15) (README.md:101)
> As extensões tiram do VS Code os assistentes de IA e tudo o que você não autorizou. (README.md:18)
> O corte de internet deixa abertos só os sites que você liberar, como uma documentação. (README.md:21) (README.md:103)
> O monitor, por padrão, não bloqueia: ele anota pendrives conectados e IAs locais abertas, e você fica com o registro. (README.md:20) (config/monitored-processes.txt:3-5) (native/App.xaml:564-590)
> E o resto fica desligado: numa prova de lógica, WAMP e banco nem entram. (README.md:88)

**Visual:** janela do Zelador à esquerda, rolando até o cartão de cada recurso; à direita, um cartão de "para quê" com uma frase curta: "Cada turma começa do zero", "Editor sem IA", "Só a documentação liberada", "Registro, não bloqueio", "Ligue só o necessário".

## Cena 04 — Preparar sessão

**Narração:**

> No laboratório, conecte o pendrive, abra o Zelador e clique em Preparar sessão. (README.md:62-64)
> Revise o resumo e confirme. (README.md:65)
> Primeiro, a máquina é limpa. (bin/setup_session.bat:43)
> Depois o WAMP sobe e o banco da prova é importado. (bin/setup_session.bat:80) (bin/setup_session.bat:176-221)
> A prova é copiada para a pasta do aluno. (README.md:16)
> E o VS Code abre direto na pasta da prova, com o monitor já rodando. (README.md:66) (bin/setup_session.bat:238)
> Quando o terminal fecha sozinho, ejete o pendrive e vá para a próxima máquina. (README.md:66-67)

**Visual:** diálogo de confirmação; linha do tempo das etapas reais do `setup_session.bat` acendendo uma a uma.

## Cena 05 — Durante a prova

**Narração:**

> Durante a prova, o monitor roda escondido, em segundo plano. (bin/MONITOR.md:11)
> Cada evento entra num relatório com data e hora. (bin/MONITOR.md:3)
> Com o corte ligado, qualquer site fora da lista aparece bloqueado no navegador. (bin/InternetWhitelist.ps1:39-44)
> Um limite honesto: o corte vale para o usuário logado e para programas que respeitam o proxy; isolamento total, só pela rede. (README.md:119)

**Visual:** console do monitor; linhas do relatório `.jsonl`; cartão "Bloqueado pela política"; selo de "limite honesto".

## Cena 06 — Encerrar sessão

**Narração:**

> No fim, abra o Zelador no computador do aluno e escolha Encerrar sessão. (README.md:73-76)
> Confirme, e o resto é automático. (README.md:76)
> A internet volta ao normal. (bin/finish_session.bat:46-52)
> O projeto do aluno vai para o seu pendrive, com o relatório do monitor; se a pasta já existir, ele cria outra, numerada, sem misturar entregas. (README.md:77-79) (bin/finish_session.bat:141-158)
> O monitor é encerrado. (bin/finish_session.bat:173-187)
> E a máquina fica limpa para a próxima turma. (README.md:80)

**Visual:** modo "Encerrar sessão"; linha do tempo do `finish_session.bat`; pasta numerada `prova-php-012` (nome + número, `bin/finish_session.bat:152`).

## Cena 07 — Primeiro uso do WAMP

**Narração:**

> Uma dica para a primeira vez em cada computador. (bin/start_wamp.bat:98-101)
> Para abrir o WAMP como administrador, o Windows pede a senha uma única vez. (bin/start_wamp.bat:99-101)
> Depois ela fica salva, e as próximas sessões seguem direto. (bin/start_wamp.bat:101)

**Visual:** console chamando o `runas`; janela pedindo a senha; WAMP aberto e MySQL respondendo.

## Cena 08 — Pronto para a prova

**Narração:**

> Configure uma vez: as escolhas ficam salvas no pendrive e valem para todas as máquinas. (README.md:34) (README.md:55)
> Baixe o Zelador em github.com/werlang/zelador. (README.md:30)
> Boa prova!

**Visual:** pendrive ejetado com segurança; cartela final com o endereço do GitHub Releases.
