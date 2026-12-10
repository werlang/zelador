# Roteiro — Como usar o Zelador

Vídeo tutorial em pt-BR para professores de laboratório.
Duração alvo: 2:30–4:30. Toda afirmação factual cita `arquivo:linha` do repositório.
Os textos de interface aparecem literais, como em `native/App.xaml`.
O texto falado de cada cena é extraído por `node script/falado.mjs`; as citações não são faladas.
Contagem falada: **636 palavras** (soma das 10 cenas, texto sem citações, medida por `node script/falado.mjs`).

## Cena 01 — O problema que o Zelador resolve

**Narração:**

> Professor, preparar o laboratório toma tempo: limpar a máquina, copiar a prova, subir o WAMP, ajustar o VS Code e recolher tudo no fim. (README.md:15-22)
> O Zelador é um aplicativo portátil para Windows, feito para professores. (README.md:5)
> Ele roda direto do pendrive, sem instalar nada. (README.md:118)

**Visual:** abertura com o nome Zelador e a prévia da janela (`docs/preview.png`); depois um pendrive conectado a um PC de laboratório.

## Cena 02 — Baixar, extrair e abrir

**Narração:**

> Baixe o release .zip na página de Releases do GitHub e extraia no pendrive. (README.md:30-31)
> Coloque a pasta da prova na raiz do pendrive. (README.md:32)
> Se a prova usar banco, deixe também o .sql dentro dessa pasta. (README.md:52)
> Dê um duplo clique em Zelador.exe. (README.md:63)
> A janela tem dois modos: Preparar sessão, para limpar, copiar e abrir; e Encerrar sessão, para salvar e limpar. (native/App.xaml:322-329)

**Visual:** página de Releases com o arquivo `Zelador-vX.Y.Z.zip`; animação de extração; árvore do pendrive com `Zelador.exe`, `bin/`, `config/` e a pasta da prova; duplo clique no executável; destaque nos cartões "Preparar sessão" e "Encerrar sessão" (`native/App.xaml:320-331`).

## Cena 03 — A tela de configuração

**Narração:**

> São quatro grupos. (native/App.xaml:385) (native/App.xaml:481) (native/App.xaml:557) (native/App.xaml:604)
> Em MÁQUINA E LIMPEZA, limpeza e ambiente: Limpar o computador, Sincronizar extensões do VS Code, Cortar internet (whitelist), Iniciar o WAMP e a Pasta de trabalho do aluno. (native/App.xaml:385-472)
> Em PROVA, arquivos e banco: Pasta de origem da prova, Remover metadados do macOS, Importar o banco da prova, Copiar a prova para a pasta do aluno e Abrir o projeto no VS Code. (native/App.xaml:481-555)
> Em MONITORAMENTO, registro: Monitorar processos, Encerrar processos monitorados durante a sessão e Registrar dispositivos externos. (native/App.xaml:557-602)
> Em ENCERRAMENTO, coleta: Copiar o projeto de volta e Pasta de resultados. (native/App.xaml:604-630)
> Tudo é salvo automaticamente. (README.md:34)

**Visual:** rolagem lenta pela tela de configuração, destacando cada grupo e os interruptores; cartão "Impacto desta sessão" no topo (`native/App.xaml:351-379`).

## Cena 04 — As listas de configuração

**Narração:**

> Quatro arquivos de texto ajustam o comportamento. (README.md:100-103)
> O cleanup-folders.txt lista as pastas que a limpeza pode apagar; fora da lista, nada é tocado. (README.md:101) (config/cleanup-folders.txt:3)
> O extensions.txt lista as extensões permitidas no VS Code: o que está fora é removido, o que falta é instalado. (README.md:100) (config/extensions.txt:3-4)
> O monitored-processes.txt lista os programas que o monitor observa. (README.md:102) (config/monitored-processes.txt:5)
> O allowed-hosts.txt libera hosts com a internet cortada; vazio, só o localhost do WAMP. (README.md:103) (config/allowed-hosts.txt:3)

**Visual:** quatro cartões com os botões "Abrir cleanup-folders.txt", "Abrir extensions.txt", "Abrir allowed-hosts.txt" e "Abrir monitored-processes.txt" (`native/App.xaml:404`, `native/App.xaml:427`, `native/App.xaml:450`, `native/App.xaml:576`); Bloco de Notas mostrando as listas e as linhas de comentário com `#`.

## Cena 05 — Preparar sessão

**Narração:**

> Confira as opções e clique em Preparar sessão. (native/App.xaml:645) (README.md:64)
> Revise o resumo e confirme. (README.md:65)
> Primeiro limpa o computador: apaga as pastas do cleanup-folders.txt e esvazia a lixeira. (bin/setup_session.bat:43) (README.md:15)
> Nessa etapa ele também sincroniza as extensões do VS Code e apaga os bancos dos projetos da pasta de trabalho. (bin/cleanup_wamp.bat:71-73) (bin/cleanup_wamp.bat:25-28)
> Depois inicia o WAMP e espera o MySQL responder. (bin/setup_session.bat:80) (bin/start_wamp.bat:56)
> Em seguida remove metadados do macOS, importa o .sql e copia a prova para a pasta de trabalho. (bin/setup_session.bat:176-221)
> Então liga o monitor e, se o corte estiver ligado, aplica a whitelist antes do VS Code. (bin/setup_session.bat:238) (bin/setup_session.bat:287-310) (bin/setup_session.bat:323)
> No fim, o terminal fecha sozinho e o VS Code abre na pasta da prova. (README.md:66)

**Visual:** botão "Preparar sessão" (`native/App.xaml:645`); janela de confirmação; console com as etapas 1/4 a 4/4, incluindo `[1/4] Running cleanup...` (`bin/setup_session.bat:43`), `[1/4] Dropping databases of projects in ...` (`bin/cleanup_wamp.bat:28`) e `[3/4] Syncing VS Code extensions...` (`bin/cleanup_wamp.bat:73`); VS Code abrindo na pasta copiada.

## Cena 06 — Durante a prova

**Narração:**

> Durante a prova, o monitor roda em segundo plano e registra em JSON quando um programa monitorado abre ou fecha e quando um dispositivo externo é conectado. (README.md:20) (bin/MONITOR.md:3)
> O relatório fica em %LOCALAPPDATA% e é exportado para a pasta do projeto no pendrive. (bin/MONITOR.md:44-45) (bin/finish_session.bat:184-187)
> O corte de internet vale para o usuário do Windows logado e para programas que obedecem ao proxy e às políticas do Chrome e do Edge. (README.md:21) (native/App.xaml:439)
> Ele não bloqueia Firefox com proxy próprio, sockets diretos, outros perfis nem o celular; para isso, o isolamento precisa ser na rede. (README.md:103) (README.md:117)

**Visual:** console real com `[4/4] Starting monitor and VS Code...` (`bin/setup_session.bat:238`) e, abaixo, três linhas de `.jsonl` com os eventos `session_start`, `watched_process_discovered` e `device_connected` (`bin/MONITOR.md:47`). O monitor roda oculto, sem ícone na bandeja (`bin/MONITOR.md:11`). Ao lado, um cartão neutro **"Bloqueado pela política"** no lugar da página externa, pela política `URLBlocklist` do Chrome/Edge, sem logotipo de terceiros (`bin/InternetWhitelist.ps1:39-44`). Selo de "limite honesto".

## Cena 07 — Encerrar sessão

**Narração:**

> No fim, conecte o pendrive, abra o Zelador.exe e escolha Encerrar sessão. (README.md:73-75)
> Clique em Encerrar sessão e confirme. (README.md:76)
> Primeiro remove o bloqueio de internet. (bin/finish_session.bat:46-52)
> Depois copia o projeto do aluno para o pendrive. (bin/finish_session.bat:56-169)
> Se a pasta de destino existir, cria uma pasta numerada em vez de misturar. (bin/finish_session.bat:141-158)
> O relatório do monitor vai junto. (README.md:79)
> Por fim, encerra o monitor e limpa o computador para a próxima turma. (bin/finish_session.bat:173-229)

**Visual:** modo "Encerrar sessão"; console **sem barra de progresso**, porque o robocopy roda com `/NP` (`bin/finish_session.bat:165`). Mostrar as linhas reais `WARNING: "..." already exists. Copying to a numbered folder instead of merging.`, `Using numbered destination: "..."`, `Copying "..." to "..."`, `Copy completed.` e `Session finished.` (`bin/finish_session.bat:149-233`). A pasta numerada aparece como `prova-php-012` — nome + número (`bin/finish_session.bat:152-155`), sem barra.

## Cena 08 — Primeiro uso do WAMP

**Narração:**

> No primeiro uso, o Zelador chama runas com savecred para abrir o WAMP como administrador. (bin/start_wamp.bat:98-101) (bin/start_wamp.bat:124-126)
> O Windows pede a senha uma vez e guarda para as próximas sessões. (bin/start_wamp.bat:99-101)
> Se o WAMP já estiver aberto, ele só inicia o serviço do MySQL. (bin/start_wamp.bat:110-114)
> O script espera até sessenta segundos pelo MySQL. (bin/start_wamp.bat:42) (bin/start_wamp.bat:56-63)

**Visual:** janela do `runas` pedindo a senha do administrador; ícone do WAMP ficando verde; console aguardando o MySQL.

## Cena 09 — JSON inválido e Recarregar

**Narração:**

> Se o settings.json estiver inválido, o Zelador mostra settings.json inválido e não sobrescreve o arquivo. (native/SessionApp.ps1:342)
> Corrija o arquivo fora do aplicativo e clique em Recarregar. (native/App.xaml:346) (native/SessionApp.ps1:676)

**Visual:** banner vermelho com o título literal `settings.json inválido` e o texto "O arquivo não será sobrescrito. Corrija-o e recarregue." (`native/SessionApp.ps1:342`); ao lado, **só** o botão `Recarregar` — `Tentar salvar` fica oculto (`native/SessionApp.ps1:67-79`, chamada `Set-Banner ... $false $true`). Editor abrindo o `config/settings.json` com uma vírgula sobrando.

## Cena 10 — Ejetar e fechar

**Narração:**

> Ao terminar, feche o Zelador e ejete o pendrive com segurança. (README.md:67)
> O monitor roda fora do pendrive, então a ejeção não interrompe o trabalho. (bin/MONITOR.md:80)
> Baixe a versão mais recente em github.com/werlang/zelador/releases. (README.md:30)
> Bom trabalho, e boa prova!

**Visual:** ícone de ejeção segura; pendrive removido; cartela final com o endereço do GitHub Releases.
