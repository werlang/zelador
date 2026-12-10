# Zelador

**Prepare e encerre provas práticas no laboratório em poucos cliques — direto do pendrive, sem instalar nada.**

O **Zelador** é um aplicativo portátil para Windows feito para professores que aplicam provas práticas em laboratórios de informática. Ele tem uma interface visual com interruptores simples onde você liga apenas o que faz sentido para a sua disciplina: um professor de Lógica de Programação pode desativar o WAMP e o banco de dados, enquanto um professor de Desenvolvimento Web pode deixar tudo ligado para subir o ambiente completo automaticamente.

[![Assista: Como usar o Zelador (vídeo de 3 minutos)](docs/video-thumbnail.jpg)](https://youtu.be/q0OF56FLMh8)

▶️ **[Assista ao tutorial em vídeo (3 min)](https://youtu.be/q0OF56FLMh8)**: monte o pendrive, escolha as opções, prepare e encerre a sessão.

![Interface do Zelador](docs/preview.png)

---

## O que o Zelador faz por você

Você marca na tela exatamente o que quer usar e o Zelador cuida do resto:

- **Limpa o computador**: remove arquivos de aulas e provas anteriores nas pastas que você configurar (Downloads, Documentos, Área de Trabalho, pastas públicas, pasta de trabalho etc.) e esvazia a lixeira.
- **Copia a prova do pendrive**: leva a pasta da prova direto para a pasta de trabalho do aluno no computador (ex.: `C:\wamp64\www` ou `C:\provas`), removendo automaticamente arquivos ocultos de macOS (`.DS_Store`, `._*`) se você preparou o pendrive em um Mac.
- **Prepara o ambiente web (opcional)**: inicia o WAMP/MySQL e importa automaticamente o arquivo `.sql` da prova.
- **Padroniza o VS Code**: remove todas as extensões que não estejam na sua lista permitida (`extensions.txt`) — incluindo assistentes de IA — e instala as que estiverem faltando.
- **Abre o VS Code pronto para o aluno**: ao terminar a preparação, o VS Code já abre diretamente na pasta da prova.
- **Monitora a sessão em segundo plano (opcional)**: roda discretamente em background e gera um relatório em JSON registrando se algum pendrive/dispositivo externo foi conectado durante a prova ou se algum programa monitorado (como Ollama, LM Studio ou outros que você listar) foi aberto.
- **Corta a internet do aluno (opcional, sem admin)**: com a opção **Cortar internet (whitelist)** ligada, os navegadores e outros programas que obedecem às configurações de proxy/política do Windows só acessam o localhost (WAMP) e os hosts que você listar em `config/allowed-hosts.txt`. Vale apenas para o perfil do Windows logado e é removido automaticamente ao encerrar a sessão.
- **Recolhe a prova e limpa a máquina no final**: ao encerrar a sessão, copia o projeto resolvido pelo aluno + o relatório do monitor para o seu pendrive e limpa o computador para a próxima turma.

---

## Passo a passo para o professor

### 1. Antes da prova (no seu computador)

1. **Baixe a versão mais recente** na página de [Releases](https://github.com/werlang/zelador/releases) (arquivo `Zelador-vX.Y.Z.zip`).
2. **Extraia o conteúdo do `.zip` no seu pendrive** (por exemplo, na raiz ou dentro de uma pasta `Zelador`).
3. **Coloque a pasta da prova na raiz do pendrive** (ex.: `E:\prova-php-01\`).
4. **Abra o `Zelador.exe`** com um duplo clique e configure os interruptores para o estilo da sua prova:
   - Tudo o que você altera é salvo automaticamente no pendrive (`config/settings.json`).
   - Se quiser ajustar quais pastas são limpas, quais extensões do VS Code são permitidas, quais programas são monitorados ou quais hosts a whitelist libera, clique nos botões **Abrir `cleanup-folders.txt`**, **Abrir `extensions.txt`**, **Abrir `monitored-processes.txt`** e **Abrir `allowed-hosts.txt`** dentro da própria interface.

Exemplo de como fica o seu pendrive:

```text
Pendrive (E:\)
├── Zelador.exe
├── bin/
├── config/
│   ├── settings.json           (criado automaticamente ao configurar)
│   ├── allowed-hosts.txt       (hosts liberados pela whitelist da internet)
│   ├── extensions.txt          (extensões permitidas no VS Code)
│   ├── cleanup-folders.txt     (pastas que serão limpas)
│   └── monitored-processes.txt (programas observados pelo monitor)
├── native/
└── prova-php-01/               (pasta com os arquivos da sua prova)
    ├── index.php
    └── banco.sql               (opcional, importado automaticamente se ligado)
```

> **Dica:** Configure uma vez no seu computador (ou no primeiro PC do laboratório) antes de passar nos demais. Como a configuração fica salva no pendrive, nas próximas máquinas é só clicar em **Preparar sessão**.

---

### 2. Na hora da prova (em cada PC do laboratório)

1. Se a prova for offline, desconecte o cabo de rede do computador — ou ligue **Cortar internet (whitelist)** no Zelador para restringir o acesso pelo perfil logado (veja a seção das listas).
2. Conecte o pendrive.
3. Dê duplo clique em **`Zelador.exe`**.
4. Confira se a opção **Preparar sessão** está marcada e clique em **Preparar sessão** no canto inferior direito.
5. Revise o resumo na janela de confirmação e confirme.
6. Aguarde o processo terminar — o terminal fecha sozinho quando tudo dá certo e o VS Code já abre na pasta da prova.
7. Feche o Zelador, ejete o pendrive e siga para o próximo computador.

---

### 3. Depois da prova (recolhendo a entrega)

1. Conecte o pendrive no computador do aluno.
2. Abra o **`Zelador.exe`**.
3. Selecione o modo **Encerrar sessão** no topo da janela.
4. Clique em **Encerrar sessão** e confirme.
5. Ao terminar, você encontrará no seu pendrive (dentro da pasta de resultados escolhida, ex.: `E:\resultados\prova-php-01\`):
   - Os **arquivos do projeto resolvido pelo aluno**;
   - O **relatório JSON do monitor** (se o monitoramento estava ligado), indicando se algum dispositivo externo foi plugado ou se algum processo monitorado foi aberto durante a prova.
6. O computador já fica limpo e pronto para a próxima aula.

---

## Exemplos de configuração por disciplina

| Perfil da prova | O que ligar | O que pode desligar |
|-----------------|-------------|---------------------|
| **Lógica / Algoritmos (Python, C, JS)** | Limpar computador, Sincronizar extensões, Copiar prova, Abrir no VS Code, Monitoramento, Copiar projeto de volta | Iniciar WAMP, Importar banco |
| **Desenvolvimento Web (PHP + MySQL)** | Todas as opções ligadas (WAMP + importação automática do `.sql` + pasta `C:\wamp64\www`) | — |
| **Só limpar o laboratório** | Limpar computador, Sincronizar extensões | WAMP, Importar banco, Copiar prova, Monitoramento, Abrir no VS Code |

> Se você desligar uma opção, os campos dependentes dela ficam desativados automaticamente na tela — sem risco de confusão.

---

## Personalizando as 4 listas

Dentro do próprio Zelador existem botões que abrem cada arquivo no Bloco de Notas:

- **`config/extensions.txt`** — lista de extensões permitidas no VS Code (um ID por linha, ex.: `ms-python.python`). Tudo o que estiver instalado fora dessa lista é removido; o que faltar é instalado.
- **`config/cleanup-folders.txt`** — lista exata das pastas que o Zelador apaga na limpeza. **Se uma pasta não estiver nesse arquivo, ela não é tocada.** Linhas começando com `#` são ignoradas.
- **`config/monitored-processes.txt`** — nomes de programas (sem `.exe`) que o monitor observa durante a prova (ex.: `ollama`, `LM Studio`, `llama-server`). O monitor não bloqueia programas; ele apenas registra horários de abertura e fechamento no JSON. Para detalhes do formato do relatório, veja [`bin/MONITOR.md`](bin/MONITOR.md).
- **`config/allowed-hosts.txt`** — hosts liberados quando a opção **Cortar internet (whitelist)** está ligada (um host ou URL por linha; `*.exemplo.com` libera só subdomínios e `.exato.exemplo.com` só o host exato). Vazio (ou só comentários), nenhum site externo é liberado — o localhost do WAMP continua acessível. O corte é aplicado ao perfil do Windows logado por proxy por usuário + políticas de URL do Chrome/Edge, **sem pedir admin**, e desfeito ao encerrar a sessão. Limitações: programas que ignoram as configurações de proxy do sistema (ex.: Firefox com proxy próprio, `curl` sem variáveis de ambiente, sockets diretos), outros perfis de usuário e o celular do aluno **não** são bloqueados. Inclua também os domínios de login/CDN que as páginas permitidas carregam, senão elas abrem pela metade.

---

## Atualização automática

Quando o computador estiver com acesso à internet (por exemplo, no seu computador antes de ir para o laboratório), o Zelador verifica automaticamente se existe uma versão nova no GitHub e exibe um botão discreto no canto superior direito para baixar e atualizar direto no pendrive, preservando suas configurações.

O vídeo tutorial fica em `promo/`, é gerado com Remotion e não faz parte do pacote do pendrive.

---

## Avisos importantes

- **Nunca execute a limpeza no seu computador pessoal.** A opção **Limpar o computador** apaga permanentemente os arquivos das pastas listadas em `cleanup-folders.txt` e esvazia a lixeira. Use apenas nos computadores do laboratório (ou desligue a limpeza ao testar).
- **Teste antes da prova.** Vale validar em uma máquina do laboratório antes do dia da avaliação para garantir que a pasta de trabalho, o WAMP (se usado) e o `code` do VS Code estão funcionando como esperado.
- **Teste a whitelist no perfil do aluno.** Se usar **Cortar internet**, abra os sites permitidos (incluindo login e arquivos que eles carregam) já logado como aluno: a whitelist vale só para aquele perfil e só para programas que obedecem ao proxy/políticas do sistema — para bloquear de verdade cabo e Wi-Fi de qualquer programa, o isolamento precisa ser na rede do laboratório.
- **Não instala nada no PC.** O Zelador roda 100% a partir do pendrive.

## Requisitos do laboratório

- Windows 10 ou 11 (64 bits) com Windows PowerShell 5.1 (já incluso no Windows)
- VS Code instalado e acessível pelo comando `code` (se usar sincronização de extensões ou abertura automática)
- WAMP64 instalado em `C:\wamp64` (apenas se usar WAMP / importação de banco MySQL)

---

## Licença

MIT — veja [LICENSE](LICENSE).
