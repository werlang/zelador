# Zelador

Automação para preparar e encerrar sessões de provas práticas em computadores de laboratório.

Inclui o **Zelador**, um aplicativo desktop nativo, offline e sem instalação para Windows x64, feito em Windows PowerShell 5.1/WPF. Ele edita o `config/settings.json` e abre os scripts de `bin/` em um console separado.

## Propósito

O script prepara os computadores do laboratório antes da prova: limpa arquivos de sessões anteriores e instala os arquivos da prova.

- **Quando usar**: antes de aplicar provas práticas nos laboratórios.
- **Ambiente**: WAMP64 para desenvolvimento web (PHP/MySQL).
- **Segurança**: os cabos de rede são removidos fisicamente dos PCs durante a prova.

## Scripts e arquivos

- **`Open-Session.cmd`**: launcher do aplicativo nativo. Não instala nada.
- **`native/SessionApp.ps1`**: aplicativo WPF, janela, confirmação e controle do workflow.
- **`native/SessionApp.Core.ps1`**: leitura/gravação estrita do settings, impacto, ambiente e planos de execução.
- **`native/App.xaml`**: interface.
- **`setup_session.bat`**: setup principal. Lê o `settings.json` opcional e executa somente as operações habilitadas: cleanup, WAMP, banco, cópia, monitor e VS Code.
- **`cleanup_wamp.bat`**: limpeza isolada (etapas 1 a 7).
- **`import_database.bat`**: importa ou remove o banco da prova.
- **`start_wamp.bat`**: inicia o WAMP e espera o MySQL.
- **`finish_session.bat`**: copia o projeto de volta, encerra o monitor e roda a limpeza.
- **`settings.json`** (opcional) e **`Read-Settings.ps1`**: configuração.
- **`Monitor.ps1`** e **`MONITOR.md`**: monitor de processos (LLMs por padrão) e dispositivos.
- **`cleanup-folders.txt`**, **`extensions.txt`** e **`monitored-processes.txt`**: listas editáveis, uma entrada por linha (`#` comenta). Pastas limpas, extensões do VS Code permitidas e processos monitorados. O aplicativo tem um botão para abrir cada uma.

Módulos opcionais: se `cleanup_wamp.bat`, `start_wamp.bat` ou `import_database.bat` não existir, o setup avisa e pula a etapa (o `import_database.bat` precisa do `start_wamp.bat`). Um módulo presente que falha no setup interrompe o workflow. No cleanup, falha ao remover um banco é aviso; a limpeza de arquivos continua. O `settings.json` só pode existir junto com o `Read-Settings.ps1`.

| Etapa | Script | Ação |
|-------|--------|------|
| 1 | cleanup | Limpa as pastas de `cleanup-folders.txt` |
| 2 | cleanup | Limpa áreas públicas "ALUNO" |
| 3 | cleanup | Limpa o perfil do usuário ALUNO |
| 4 | cleanup | Remove os bancos dos projetos do www |
| 5 | cleanup | Limpa a pasta www |
| 6 | cleanup | Sincroniza extensões do VS Code (também roda sozinho com `cleanup=false` e `syncExtensions=true`) |
| 7 | cleanup | Esvazia a lixeira |
| 8 | setup | Inicia o WAMP |
| 9 | setup | Remove metadados do macOS, importa o banco e copia a prova |
| 10 | setup | Inicia o monitor |
| 11 | setup | Abre o VS Code |
| 12 | finish | Copia o projeto de volta para o pendrive |
| 13 | finish | Encerra o monitor e grava o log |
| 14 | finish | Limpa o computador |

## Como usar

### Aplicativo Sessão de prova (recomendado)

1. Copie para a raiz do pendrive: `Open-Session.cmd`, a pasta `native/`, os scripts `.bat`, `Read-Settings.ps1`, `Monitor.ps1`, `extensions.txt`, `cleanup-folders.txt`, `monitored-processes.txt`, `README.md`, `MONITOR.md` e, se usar, `settings.json`.
2. Dê duplo clique em `Open-Session.cmd`.
3. Escolha **Preparar sessão** ou **Encerrar sessão**.
4. Edite a configuração na janela. Alterações são salvas automaticamente ao sair do campo, ao marcar uma opção ou após uma pequena pausa.
5. Confirme o impacto. O console abre em uma janela separada e visível; o aplicativo acompanha somente o processo `cmd` e informa o código de saída observado.

A pasta da prova (`sourceFolder`) fica ao lado do `Open-Session.cmd` e dos scripts, na raiz do pendrive. No encerramento, a pasta de resultados é criada na raiz do pendrive: `<letra>:\<destinationFolder>\<projeto>`.

O aplicativo exige Windows x64 com Windows PowerShell 5.1. Não há instalador, servidor, pacote externo, fonte externa ou acesso à rede. O `Open-Session.cmd` usa o PowerShell do sistema em `%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe`.

### Execução manual

1. Remova o cabo de rede.
2. Insira o pendrive.
3. Execute `setup_session.bat` (ou use o aplicativo).
4. Digite a pasta da prova quando solicitado, se `sourceFolder` não estiver definido.
5. Aguarde a conclusão.

### Só limpar

Execute `cleanup_wamp.bat`. Ele faz as etapas 1 a 7 e não pede pasta.

### Estrutura do pendrive

```
Pendrive (E:\ ou F:\)
├── Open-Session.cmd
├── native/
│   ├── SessionApp.ps1
│   ├── SessionApp.Core.ps1
│   └── App.xaml
├── setup_session.bat
├── finish_session.bat
├── cleanup_wamp.bat
├── import_database.bat
├── start_wamp.bat
├── Monitor.ps1
├── MONITOR.md
├── Read-Settings.ps1
├── settings.json             opcional
├── settings.example.json
├── extensions.txt
├── cleanup-folders.txt
├── monitored-processes.txt
└── prova-php-01/
```

## Aplicativo nativo

### Interface e confirmação

- “Zelador” no topo, faixa pine e ação principal verde. Em 760×535 a primeira configuração editável e a ação principal aparecem juntas; a lista longa de impacto fica em **Ver todos os efeitos**.
- Cada opção é um cartão com um interruptor. Campos de pasta e botões de lista (**Abrir extensions.txt**, **Abrir cleanup-folders.txt**, **Abrir monitored-processes.txt**) só ficam ativos quando a opção booleana que os usa está ligada; desligada, o bloco fica esmaecido.
- A confirmação de limpeza é sempre exibida. Quando `copyProjectBack` é `false` e `cleanup` é `true`, o botão de encerrar só é liberado após marcar explicitamente que o projeto será apagado sem cópia. **Cancelar** é o foco/padrão.
- O aplicativo não fecha durante a execução do workflow. Ao fechar, tenta salvar; se não conseguir, continua aberto para tentar de novo.
- O fixture/captura é sempre inerte: nunca inicia um workflow.

### Configuração e conflitos

- As 14 chaves do `settings.json` são cobertas. Chaves desconhecidas e valores conhecidos não editados são preservados. `null`, ausência e texto em branco usam o padrão documentado.
- O parser é estrito: JSON com vírgula final, comentários, aspas simples, `NaN`, `Infinity`, `0x10`, `01`, `undefined`, chave sem aspas ou escape inválido é recusado. Um arquivo inválido nunca é sobrescrito; corrija fora do aplicativo e use **Recarregar**.
- Textos com aspas, quebras de linha ou caracteres reinterpretáveis pelos `.bat` (`%`, `!`, `&`, `|`, `<`, `>`, `^`, `(`, `)`) são recusados no campo.
- UTF-8 com ou sem BOM é lido e preservado. UTF-16/UTF-32 é recusado.
- Antes de salvar, a revisão do arquivo é comparada com a última leitura. Se outro programa alterou o arquivo, o salvamento é recusado e o arquivo externo permanece. O aplicativo oferece **Recarregar**.
- A gravação usa um temporário na mesma pasta e `File.Replace` com backup no Windows. O hash dos bytes realmente deslocados é comparado à revisão confirmada. Em conflito, o `.bak` exato é preservado e o caminho é informado; o aplicativo não faz rollback inseguro por cima de um terceiro escritor. Arquivos de sistema sem a primitiva segura fazem o salvamento falhar com o original preservado.
- A primeira criação de `settings.json` usa `File.Move` sem sobrescrever, de modo que um arquivo criado por outro programa nunca é adotado silenciosamente. Se o arquivo aparecer depois da confirmação, a execução para e pede nova confirmação.

### Execução segura

- O aplicativo inicia apenas `.\setup_session.bat` ou `.\finish_session.bat` na pasta do projeto, via `cmd.exe` do sistema, com console visível e interativo. Nenhum valor de configuração vai na linha de comando.
- Um mutex impede execução duplicada. O `settings.json` é aberto com `FileShare.Read` antes do início e mantido travado até o processo `cmd` terminar.
- O ambiente do filho é canônico: os valores confirmados de todas as 14 chaves são preseedados, variáveis internas herdadas são removidas e o diretório do Windows PowerShell é prependado ao `PATH`. `NoDefaultCurrentDirectoryInExePath=1` evita resolução de executáveis a partir do pendrive.
- O código de saída relatado é o observado no processo `cmd`. O aplicativo nunca declara que a prova foi preparada ou encerrada com sucesso.
- O log do monitor, quando houver monitor ativo e a exportação for concluída, fica na cópia do projeto; com `copyProjectBack=false`, fica na pasta do executável/scripts, não necessariamente na raiz do pendrive.
- Se a limpeza estiver ativa, a pasta de resultados não pode ficar dentro do www na mesma unidade; a confirmação anterior e a trava de revisão impedem que uma alteração externa troque a ação destrutiva confirmada.

### Captura e testes inertes

Capture sem abrir janela interativa e sem iniciar workflow:

```powershell
powershell.exe -NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File native\SessionApp.ps1 `
  -FixtureRoot C:\temp\pre-test-fixture -CaptureOut C:\temp\pre-test-capture.png -Inert
```

- `FixtureRoot` deve ser uma cópia descartável, nunca o projeto real. O aplicativo recusa a raiz do projeto.
- Em Windows/WPF, a captura usa a mesma `Load-Settings`/`Wire-UI`, faz uma edição de fixture com salvamento real, chama `Measure`/`Arrange`/`UpdateLayout` e grava `<base>-900x680.png` e `<base>-760x535.png`, além de `<base>.json`.
- Fora do Windows, ou sem WPF, a captura grava somente `<base>.json` com `RenderMode=json-fallback`, `WpfRendered=false` e a evidência da edição de fixture. Nenhum batch é executado.

Testes puros:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native\SessionApp.Tests.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests\Read-Settings.Tests.ps1
```

## Configurações (settings.json)

O `setup_session.bat` e o `finish_session.bat` leem um `settings.json` opcional. Sem o arquivo, ou sem uma chave, vale o padrão: tudo habilitado. Valores inválidos param o script com erro; chaves desconhecidas geram aviso.

| Chave | Tipo | Padrão | Script | O que faz |
|-------|------|--------|--------|-----------|
| `cleanup` | boolean | `true` | setup, finish | Executa o `cleanup_wamp.bat`; somente as pastas listadas em `cleanup-folders.txt` são apagadas |
| `syncExtensions` | boolean | `true` | setup, finish | Sincroniza as extensões do VS Code com `extensions.txt`, mesmo com `cleanup=false` |
| `workFolder` | string | `C:\wamp64\www` | setup, finish | Pasta no computador onde o aluno fará a prova (ex.: `C:\wamp64\www`, `C:\provas`) |
| `sourceFolder` | string | pergunta | setup, finish | Pasta de origem da prova, em caminho relativo à pasta dos scripts |
| `removeMacosJunk` | boolean | `true` | setup | Remove `.DS_Store`, `._*`, `.localized`, `.apdisk`, `.VolumeIcon.icns`, `.com.apple.timemachine.donotpresent` e as pastas `.Spotlight-V100`, `.Trashes`, `.fseventsd`, `.TemporaryItems`, `.AppleDouble`, `.DocumentRevisions-V100` da pasta de origem da prova antes de copiar |
| `startWamp` | boolean | `true` | setup, finish | Inicia o WAMP |
| `importDb` | boolean | `true` | setup | Importa o banco da prova |
| `dbFile` | string | único `.sql` | setup | Nome ou caminho relativo do `.sql` |
| `copyProject` | boolean | `true` | setup | Copia a prova para a pasta de trabalho do aluno (`workFolder`) |
| `monitorProcesses` | boolean | `true` | setup, finish | Registra quando os processos de `monitored-processes.txt` abrem e fecham (qualquer programa, não só LLMs) |
| `monitorExternalDrive` | boolean | `true` | setup, finish | Registra no log pendrives, HDs e outros dispositivos conectados durante a sessão; o pendrive da prova é ignorado |
| `openInVscode` | boolean | `true` | setup | Abre o projeto copiado no VS Code |
| `copyProjectBack` | boolean | `true` | finish | Copia o projeto da pasta de trabalho do aluno de volta |
| `destinationFolder` | string | pergunta | finish | Pasta de resultados na raiz do pendrive |

Campos de texto em branco removem a chave e restauram o padrão. `null` também significa “não definido”. No encerramento, o log do monitor fica na cópia; com `copyProjectBack=false`, na pasta do executável/scripts. Com `cleanup=true` e `copyProjectBack=false`, o finish apaga o projeto sem salvar cópia (se a pasta estiver em `cleanup-folders.txt`) e avisa antes.

As chaves antigas `wampFolder`, `monitorLocalLlm` e `llmProcesses` foram substituídas por `workFolder`, `monitorProcesses` e pelo arquivo `monitored-processes.txt`; se ainda estiverem no `settings.json`, geram só um aviso e são ignoradas.

## Importar o banco da prova

O `import_database.bat` procura um `.sql` na pasta da prova e importa no MySQL do WAMP. Usa o `mysql.exe` do WAMP (`C:\wamp64\bin\mysql\...` ou `C:\wamp\...`), usuário `root` sem senha.

| Comando | O que faz |
|---------|-----------|
| `import_database.bat prova-php-01` | Importa o `.sql` encontrado |
| `import_database.bat prova-php-01 cleanup` | Remove o(s) banco(s) do `.sql` |

- Com `DB_FILE` (`dbFile`), só esse arquivo é importado. Nome simples é procurado nas subpastas; caminho relativo é lido da pasta da prova. Caminhos com `..` ou absolutos são recusados.
- Sem `.sql`, o script avisa e termina sem erro. Com mais de um `.sql` e sem `DB_FILE`, dá erro.
- No modo `cleanup`, lê `CREATE DATABASE`/`CREATE SCHEMA`/`USE` e remove com `DROP DATABASE IF EXISTS`; bancos de sistema nunca são removidos.
- O `cleanup_wamp.bat` usa o modo cleanup em cada pasta do www antes de apagá-la.

## Listas editáveis

- **`cleanup-folders.txt`**: lista completa das pastas limpas pelo `cleanup_wamp.bat` (uma entrada por linha; `#` comenta). Se uma pasta — inclusive `C:\wamp64\www`, pastas públicas ou perfil do usuário — não estiver no arquivo, ela **não** é apagada. Aceita caminho simples (esvazia a pasta), `subfolders:<caminho>` (esvazia cada subpasta, usado nas pastas públicas) e `profile:<caminho>` (limpa um perfil do Windows preservando `AppData`, ocultos/sistema e iniciados por `.`). Variáveis como `%USER_PROFILE_ROOT%` e `%WORK_FOLDER%` são expandidas; raízes de unidade e caminhos muito curtos são recusados.
- **`monitored-processes.txt`**: um nome de processo por linha, sem `.exe`. Sem nenhum nome, vale a lista padrão do `Monitor.ps1`. Pode ser qualquer programa.
- **`extensions.txt`**: abaixo.

## Extensões do VS Code

O `cleanup_wamp.bat` ajusta o VS Code para bater exatamente com `extensions.txt`: remove extensões fora da lista e instala as que faltam. Edite `extensions.txt` com um ID por linha. A etapa é controlada pela chave `syncExtensions`. A limpeza remove extensões de IA e outras não permitidas durante a prova.

## Caminhos

| Variável | Caminho | Descrição |
|----------|---------|-----------|
| `WAMP_WWW` | `C:\wamp64\www` | Raiz do servidor web |
| `ALUNO_PROFILE` | `C:\Users\aluno` | Perfil padrão dos alunos |
| `DOC_PATH` | `D:\Documentos\aluno` | Pasta pública PT-BR |
| `DOCS_PATH` | `D:\Documents\aluno` | Pasta pública EN |

O aplicativo remove valores herdados dessas variáveis de ambiente do processo filho, para que a limpeza use os padrões divulgados na confirmação. `MYSQL_PASS`, `MYSQL_START_TIMEOUT` e `WAMP_ADMIN_USER` continuam disponíveis.

## Avisos

- **Script destrutivo**: apaga permanentemente arquivos e projetos.
- **Somente laboratórios**: nunca execute em máquina pessoal.
- **Teste antes**: valide em um PC de teste.
- **Backup**: faça backup se necessário.
- A limpeza apaga todas as pastas listadas em `cleanup-folders.txt` (incluindo `C:\wamp64\www`, pastas públicas e perfil do aluno, se presentes no arquivo), remove bancos dos projetos em `workFolder`, sincroniza extensões e esvazia a lixeira.

## Requisitos

- Windows 10/11 x64
- Windows PowerShell 5.1 (incluso no Windows)
- WAMP64 instalado em `C:\wamp64`
- VS Code acessível por `code`

## Empacotamento

A distribuição é uma pasta/ZIP portátil, sem instalador, contendo `Open-Session.cmd`, `native/` (apenas runtime), os scripts originais, `Read-Settings.ps1`, `Monitor.ps1`, `MONITOR.md`, `README.md`, `LICENSE`, `settings.example.json`, `extensions.txt`, `cleanup-folders.txt` e `monitored-processes.txt`. O `settings.json` real nunca entra no pacote. Não há Node.js, Electron, pacote npm, servidor ou download em runtime.

## Licença

MIT License - veja [LICENSE](LICENSE).
