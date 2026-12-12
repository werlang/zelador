# Zelador Remote — plano de implementação

> **Status:** planejado, não implementado. Este documento é a especificação de produto e de
> arquitetura para implementação futura; nada aqui faz parte da versão atual do Zelador.
>
> **Substitui** a nota anterior `Zelador Remote — ideia para uma próxima versão`. O Zelador
> atual (USB, offline, zero-install) continua sendo a base, o bootstrap e o fallback desta
> extensão. A especificação do produto atual está no [`README.md`](../README.md) e a do
> monitor em [`bin/MONITOR.md`](../bin/MONITOR.md).

---

## 1. Resumo

O **Zelador Remote** estende o Zelador para operação em rede local. O computador do professor
hospeda um servidor leve; os alunos acessam uma página web, baixam o **Zelador Client** e o
executam; o cliente abre uma conexão WebSocket com o servidor. Pelo painel web, o professor
controla cada máquina conectada individualmente ou todas ao mesmo tempo.

O produto cobre seis grupos de capacidade:

1. **Controle** — enviar comandos, identificar e renomear clientes.
2. **Arquivos** — enviar arquivos para o cliente e recolher arquivos do cliente.
3. **Fluxos do Zelador** — executar remotamente a preparação e o encerramento da sessão,
   reutilizando a lógica que já existe no pendrive.
4. **Visibilidade** — captura de tela pontual e feed ao vivo descartável (janela de poll,
   por exemplo 0,5 s).
5. **Alertas** — receber os eventos do monitor do cliente (processos observados, dispositivos
   externos, lacunas de cobertura e futuros relatórios de um monitor com LLM).
6. **Área de transferência** — ler o clipboard do cliente sob demanda.

Tudo funciona na LAN, sem nuvem, sem abrir porta de entrada nas máquinas dos alunos e sem
instalação prévia. O pendrive continua sendo o modo offline e o fallback: ele pode carregar o
servidor e o pacote do cliente, e a operação local continua funcionando sem rede.

## 2. Contexto e relação com o Zelador atual

| Hoje (Zelador USB) | Com o Zelador Remote |
|---|---|
| O professor vai de máquina em máquina. | O professor opera todas as máquinas do painel. |
| O pendrive leva a prova e traz os resultados. | O servidor empurra a prova e recolhe os resultados pela rede. |
| O monitor grava um JSONL local e o professor o recolhe no fim. | O monitor continua local, e o cliente encaminha os eventos ao servidor em tempo real. |
| A whitelist de internet é aplicada por máquina. | A whitelist continua local, mas precisa liberar o host do servidor. |
| Funciona sem rede. | Exige rede local entre professor e alunos; o modo USB continua disponível. |
| Zero-install a partir do pendrive. | Servidor portátil na máquina do professor; cliente executado sem instalação nas máquinas dos alunos. |

O Remote **não substitui** o fluxo atual. Ele é outro canal de operação sobre os mesmos
workflows (`setup_session.bat` / `finish_session.bat`), com o mesmo cuidado de ambiente,
mutex e validação de configuração.

## 3. Objetivos

| ID | Objetivo |
|---|---|
| G-01 | Um servidor leve na máquina do professor, acessível pela LAN, sem dependência de nuvem. |
| G-02 | Entrega do cliente por página web, sem instalador e sem conhecimento técnico do aluno. |
| G-03 | Conexão persistente cliente ↔ servidor por WebSocket, com reconexão automática. |
| G-04 | Painel web para controlar um cliente ou todos, com resultado e histórico por comando. |
| G-05 | Identidade operacional por cliente: nome de exibição editável, cor e healthcheck visual. |
| G-06 | Transferência bidirecional de arquivos com integridade, progresso, retomada e cancelamento. |
| G-07 | Execução remota dos fluxos de preparação/encerramento do Zelador com a mesma semântica do modo USB. |
| G-08 | Captura de tela pontual e feed ao vivo descartável para acompanhamento em tempo real. |
| G-09 | Recebimento de alertas do monitor e de outras fontes do cliente, com inbox no painel. |
| G-10 | Leitura sob demanda da área de transferência do cliente, com prazo e auditoria. |
| G-11 | Operação inteiramente local, com dados sob controle do professor e retenção configurável. |

## 4. Não-objetivos (v1)

| ID | Fora de escopo | Motivo |
|---|---|---|
| N-01 | Nuvem, login em conta externa, acesso pela internet. | Exame é local e a sala pode estar sem internet; a superfície aumentaria sem necessidade. |
| N-02 | Desktop remoto interativo (mouse e teclado). | Outro produto, com latência, responsabilidade e complexidade próprias. |
| N-03 | Shell arbitrário ou execução livre de comandos digitados pelo operador. | Um vazamento de senha viraria botnet da sala; o vocabulário de comandos é fechado. |
| N-04 | Persistência como serviço privilegiado ou mecanismo que o aluno não possa encerrar. | Sem admin/TI não há imposição; o servidor detecta offline, não impede. |
| N-05 | Instalação silenciosa ou operação oculta. | O cliente é visível, com indicadores; vigilância encoberta não é o propósito. |
| N-06 | Câmera, microfone, keylogger, histórico contínuo de clipboard ou gravação contínua de tela. | Minimização de dados; não são necessários para aplicar uma prova prática. |
| N-07 | Cliente em macOS/Linux na v1. | O laboratório é Windows; o servidor pode ser multiplataforma. |
| N-08 | Transferência direta cliente ↔ cliente. | Só o servidor é o ponto de confiança; simplifica autorização e auditoria. |

## 5. Decisões de escopo

| ID | Decisão | Consequência |
|---|---|---|
| D-01 | **LAN-first**: o servidor roda na máquina do professor e escuta só na rede local. | Sem conta, sem relay, sem dependência de internet; o professor precisa informar o endereço. |
| D-02 | **Vocabulário fechado de comandos**, validado no servidor e no cliente. | O "controle da máquina" é operacional e auditável, não um RAT genérico. |
| D-03 | O cliente roda **como o usuário logado**, sem admin na v1. | UAC interativo (ex.: `runas` do WAMP) precisa ser tratado como exceção explícita. |
| D-04 | **Pareamento aprovado pelo professor** + credencial única por dispositivo. | Baixar o cliente não basta para conectar; revogação é por máquina. |
| D-05 | **TLS por padrão**, com o cliente fixando a impressão digital do certificado. | Evita MITM na LAN; o painel aceita o aviso de certificado autoassinado uma vez. |
| D-06 | O servidor é a **única fonte de verdade**; o cliente nunca aceita comando de outro par. | Sem canal cliente ↔ cliente e sem comando local forjado. |
| D-07 | **Visibilidade**: o cliente mostra estado, servidor conectado e atividade de tela/clipboard. | Requisito de confiança, de antivírus e de conformidade. |
| D-08 | **Dados ficam locais**, com retenção curta e exportação explícita. | Privacidade dos alunos e controle do professor. |
| D-09 | O pendrive/USB continua sendo bootstrap e fallback. | O lab pode operar sem rede; o servidor pode até rodar a partir do pendrive. |
| D-10 | **Backpressure e descarte** no feed ao vivo; nenhum frame ao vivo é gravado. | O feed é para acompanhar, não para arquivar. |

## 6. Atores e papéis

| Ator | Papel |
|---|---|
| **Professor / operador** | Inicia o servidor, autentica no painel, aprova clientes, envia comandos, acompanha e recolhe resultados. |
| **Servidor** | Ponto central: serve o painel e o download, autentica, pareia, roteia comandos, guarda arquivos/metadados e audita. |
| **Cliente / aluno** | Máquina do laboratório que baixa e executa o agente, pareia e obedece ao vocabulário de comandos. |
| **Monitor** | Módulo local (`bin/Monitor.ps1`) que observa processos e dispositivos e gera eventos que o cliente encaminha. |
| **Monitor LLM (futuro)** | Fonte de relatórios semânticos que entra pelo mesmo canal de alertas, sem mudar o protocolo. |
| **TI da instituição (opcional)** | Assina/libera o executável, define política de execução e firewall; não é necessário para o modelo de dados. |
| **Futuro: co-professor** | Segundo operador com papel restrito; o esquema já prevê `role`, a UI da v1 é de operador único. |

## 7. Arquitetura

### 7.1 Topologia

```text
                     Máquina do professor (servidor)
┌─────────────────────────────────────────────────────────────────┐
│  Navegador do professor                                        │
│      │ HTTPS + WS (painel)                                     │
│      ▼                                                        │
│  Servidor Zelador Remote                                       │
│   ├─ HTTP estático: painel + página de download                 │
│   ├─ WS /ws/client: clientes do laboratório                     │
│   ├─ WS /ws/dashboard: eventos do painel                        │
│   ├─ fila de comandos + jobs                                    │
│   ├─ transferências de arquivo                                 │
│   ├─ cache de frames ao vivo                                   │
│   ├─ inbox de alertas                                          │
│   └─ armazenamento em disco (data/)                             │
└─────────────────────────────────────────────────────────────────┘
              ▲  conexão de saída (WSS) dos clientes
      ┌───────┼───────────────┐
┌─────┴─────┐ ┌─────┴─────┐ ┌─────┴─────┐
│ Cliente 1 │ │ Cliente 2 │ │ Cliente N │  Windows 10/11
│ agente    │ │ agente    │ │ agente    │  + monitor local
└───────────┘ └───────────┘ └───────────┘
```

Princípios:

- O cliente **inicia** a conexão; nenhuma máquina de aluno abre porta de entrada.
- O servidor é o único ponto de confiança e o único que fala com todos.
- O painel é um cliente web comum autenticado; não tem privilégio implícito.
- O protocolo é a interface estável; a linguagem de implementação pode mudar sem quebrá-lo.

### 7.2 Fluxo de conexão

```text
Professor                     Servidor                         Aluno
   │                             │                               │
   │ abre https://IP:porta       │                               │
   │────────────────────────────▶│                               │
   │ inicia sessão / aprova      │                               │
   │                             │◀── abre a página de download ──│
   │                             │─── baixa Zelador Client ──────▶│
   │                             │                               │ executa
   │                             │◀── hello + pair.request ───────│
   │◀── pedido pendente ─────────│                               │
   │── aprova ──────────────────▶│                               │
   │                             │─── pair.ok + credencial ─────▶│ guarda via DPAPI
   │                             │◀── auth / heartbeat ──────────│
   │◀── cliente online ──────────│                               │
   │── comando / broadcast ─────▶│─── command ──────────────────▶│
   │◀── resultado ───────────────│◀── result / progress ─────────│
```

Na reconexão (queda de rede, reinício do cliente), o cliente usa a credencial guardada e
volta ao mesmo `clientId` sem novo pareamento. Se o servidor revogou a máquina, a conexão é
recusada e o cliente volta à tela de pareamento.

### 7.3 Servidor

Responsabilidades:

- Servir a página de download e os arquivos estáticos do painel.
- Manter o endpoint WebSocket dos clientes e o dos navegadores do painel.
- Autenticar o painel e parear/revogar clientes.
- Validar comandos contra o esquema; criar jobs idempotentes; agregar resultados de broadcast.
- Receber e entregar arquivos com hash e retomada.
- Manter o cache do último frame por cliente; repassar para os assinantes do painel.
- Persistir metadados, alertas e auditoria; aplicar retenção.
- Detectar clientes offline por heartbeat e refletir o estado no painel.

O servidor não executa código do cliente. Ele interpreta e valida mensagens; nunca chama
`Invoke-Expression` com conteúdo vindo da rede.

### 7.4 Cliente

Responsabilidades:

- Interface mínima de primeira execução: endereço do servidor, pareamento e status.
- Ícone de bandeja sempre visível com estado da conexão e dos recursos ativos.
- Reconexão com recuo exponencial; fila local limitada de comandos pendentes.
- Executor de comandos por tabela de despacho (nome → função), sem eval.
- Captura de tela, overlay de identidade, leitura de clipboard (thread STA) e transferência de arquivos.
- Encaminhamento de eventos do monitor e de logs do Zelador.
- Sandbox de arquivos por raízes permitidas; nunca aceita caminho absoluto vindo do servidor.
- Indicadores visuais quando o feed de tela ou o clipboard estão ativos.

### 7.5 Painel (dashboard)

- Login e configuração inicial.
- Lista/grid de clientes com estado, nome, usuário, IP, latência, cor e ações rápidas.
- Aprovação de pendentes.
- Detalhe por cliente com abas: visão geral, comandos, arquivos, tela, alertas, clipboard e logs.
- Compositor de broadcast com seleção de alvos e confirmação de comandos destrutivos.
- Inbox de alertas, galeria de capturas, histórico de comandos e auditoria.
- Configuração da sessão, endereço/rede, retenção e exportação.

### 7.6 Distribuição do cliente

A página `GET /` (sem autenticação, apenas na LAN) mostra:

- nome do servidor e estado;
- botão **Baixar Zelador Client** (zip ou executável, versão e SHA-256);
- instruções curtas: baixar → executar → informar o endereço → aguardar aprovação;
- QR code opcional do endereço do servidor;
- aviso de que é um ambiente de prova e que a máquina poderá ser acompanhada.

A página não lista clientes, não mostra o código de pareamento (quando esse modo é usado) e
não dá acesso ao painel. O código, quando existir, é dito em voz alta pelo professor ou escrito
no quadro.

## 8. Protocolo

### 8.1 Transporte e envelope

- **Transporte:** WebSocket sobre HTTPS (`wss://`), um canal por cliente e um por painel.
- **Texto:** JSON UTF-8 para controle.
- **Binário:** frames de imagem JPEG e chunks de arquivo; sempre precedidos por uma mensagem
  JSON de metadados correlacionada, aproveitando a ordem garantida do WebSocket.
- **Versão do protocolo:** inteiro `v` no envelope, negociado no `hello`. Versão maior que a
  suportada gera `error E_VERSION` e desconexão.
- **Limites padrão:** texto ≤ 256 KiB; frame binário ≤ 1 MiB; mensagens por segundo por
  conexão limitadas; JSON com profundidade e número de campos limitados.

Envelope:

```json
{
  "v": 1,
  "id": "msg-01JQ8Z3K6M4T9R2W7X1C5V0B8N",
  "type": "command",
  "ts": "2026-12-11T14:02:11.482Z",
  "reply_to": null,
  "payload": {}
}
```

| Campo | Obrigatório | Semântica |
|---|---|---|
| `v` | sim | Versão do protocolo. |
| `id` | sim | Identificador único da mensagem (ULID ou UUID). |
| `type` | sim | Tipo do catálogo (seção 8.4 e seguintes). |
| `ts` | sim | Instante UTC em ISO-8601, gerado pelo emissor. |
| `reply_to` | não | `id` da mensagem respondida, quando for resposta. |
| `payload` | sim | Objeto específico do tipo, validado por esquema. |

### 8.2 Handshake, pareamento e autenticação

Primeira conexão:

```text
Cliente                              Servidor
  │── hello ──────────────────────────▶│
  │── pair.request (code opcional) ────▶│  cria pedido pendente
  │                                    │  painel mostra o pedido
  │◀─ pair.pending ────────────────────│  (opcional; aguardando aprovação)
  │◀─ pair.ok { clientId, token } ─────│  após aprovação do professor
  │── auth (reconexões) ──────────────▶│
  │◀─ welcome { sessionId, config } ───│
```

Regras:

- `hello` informa versão do agente, versão do protocolo, nome da máquina, usuário, SO,
  capacidades (`screen`, `clipboard`, `files`, `zelador`, `monitor`) e um nonce.
- **Modo aprovação (padrão):** o professor vê o pedido com nome da máquina, usuário, IP,
  versão e capacidades e aprova no painel. Não há código para vazar.
- **Modo código (opcional):** o servidor gera um código de 6 dígitos, válido por 5 minutos,
  uso único, com no máximo 5 tentativas e limite por IP. Útil para muitas máquinas ao mesmo tempo.
- `pair.ok` entrega um `token` aleatório de 32 bytes (base64url). O cliente o protege com
  DPAPI (`CurrentUser`); o servidor guarda somente o hash. O token nunca aparece em log.
- Toda conexão seguinte envia `auth` com `clientId` + token. Comparação em tempo constante,
  token revogado ou expirado é recusado.
- O servidor mantém a lista de máquinas pareadas e revogadas; revogar fecha a conexão na hora.
- Um cliente só recebe comandos depois de autenticado. Mensagens antes de `welcome` são recusadas.

### 8.3 Heartbeat e estados

- `ping`/`pong` a cada **5 s**; sem resposta em **10 s** o cliente fica `degraded`; em **15 s**,
  `offline`. O servidor detecta a queda; o cliente também detecta servidor mudo.
- O cliente envia `heartbeat` periódico com `seq`, uptime, profundidade da fila, uso de CPU/memória
  (opcional) e métricas de captura.
- Reconexão do cliente: recuo exponencial com jitter (1 s, 2 s, 4 s… máximo 30 s), respeitando
  `Retry-After` do servidor.

| Estado do cliente | Significado |
|---|---|
| `pending` | Conectado, aguardando aprovação de pareamento. |
| `online` | Autenticado e saudável. |
| `busy` | Executando job do Zelador ou transferência longa. |
| `streaming` | Feed de tela ativo para o painel. |
| `degraded` | Heartbeat atrasado ou recurso parcialmente indisponível. |
| `offline` | Sem conexão; pode voltar sozinho. |
| `revoked` | Pareamento revogado; precisa parear de novo. |

### 8.4 Catálogo de comandos (servidor → cliente)

Comandos são nomes fechados com argumentos validados por esquema. A tabela descreve a v1.

| Comando | Argumentos principais | Resultado | Observações |
|---|---|---|---|
| `sys.info` | `{}` | SO, máquina, usuário, IP, uptime, versão, capacidades, raízes de arquivo, disco livre. | Somente leitura. |
| `sys.healthcheck` | `{ showIdentity, durationMs, label, color }` | RTT, desvio de relógio, checks (WS, tela, clipboard, arquivos, Zelador, monitor, WAMP), confirmação do overlay. | Testa a conexão e mostra identidade visual (8.5 / 9.3). |
| `identity.show` | `{ label, color, durationMs }` | `{ shownAt }` | Banner + borda colorida, click-through, auto-dismiss. |
| `identity.hide` | `{}` | ok | Remove o overlay antes do prazo. |
| `identity.set` | `{ displayName, color }` | ok | Atualiza nome/cor usados no overlay e na bandeja; disparado por rename. |
| `zelador.status` | `{}` | Configuração atual resumida, monitor ativo, mutex livre, WAMP ativo. | Não altera nada. |
| `zelador.prepare` | `{ profile }` | Job com progresso e logs; resultado final com etapas. | Executa `setup_session.bat` com o plano de lançamento existente. |
| `zelador.finish` | `{ profile, collectToInbox }` | Job com progresso e logs; resultados na inbox. | Executa `finish_session.bat`; upload antes da limpeza final. |
| `monitor.report` | `{ since? }` | Eventos recentes do monitor, estado ativo e caminho do log. | Complementa os alertas empurrados. |
| `screen.capture` | `{ maxWidth?, quality?, monitor? }` | Metadados + frame JPEG. | Uma captura; o servidor salva em disco. |
| `screen.stream.start` | `{ fps, maxWidth, quality, monitor? }` | `streamId` + frames até `stop`. | Padrão 2 fps (0,5 s), máximo configurável. |
| `screen.stream.stop` | `{ streamId }` | ok | Também encerra por timeout ou desconexão. |
| `clipboard.get` | `{ formats }` | Texto (v1), tamanho, truncado. | Thread STA; conteúdo não é persistido. |
| `clipboard.set` | `{ text }` | ok | Opcional na v2; exige confirmação dupla. |
| `file.push` | `{ transferId, manifest }` | aceite/progresso/conclusão. | Servidor → cliente, sandbox de destino. |
| `file.pull` | `{ transferId, root, paths }` | aceite/progresso/conclusão. | Cliente → servidor, raízes permitidas. |
| `client.message` | `{ text, level }` | ok | Toast para o aluno; útil para avisos do professor. |
| `agent.update` | `{ packageId, sha256 }` | progresso + reinício. | Só pacote assinado; fase posterior. |
| `agent.quit` | `{ force }` | ok antes de encerrar. | Nunca no broadcast por padrão. |

A execução remota do Zelador **não** aceita um caminho arbitrário de `.bat`: o cliente resolve
o workflow pelo nome (`prepare`/`finish`) e usa os scripts locais do pacote Zelador.

### 8.5 Ciclo de vida de comandos, progresso e erros

```text
queued → sent → accepted → running → succeeded
                                  ├→ failed
                                  ├→ expired
                                  └→ cancelled
```

- Cada comando carrega `commandId`, `idempotencyKey`, `deadline` e `args`.
- O cliente mantém um cache LRU de chaves já executadas (10 min). Um retry devolve o resultado
  anterior em vez de preparar a sessão duas vezes.
- `command.progress` informa `{ commandId, percent, stage, message }`; `command.result` fecha o
  ciclo com `status`, `data` ou `error`.
- Broadcast: o servidor cria um `batchId` e um comando filho por cliente; o painel mostra
  agregado (sucesso, falha, expirado, offline) e permite abrir cada filho.
- Resultados grandes (logs) vão paginados ou por arquivo na inbox, não em uma única mensagem.

| Código | Significado |
|---|---|
| `E_DENIED` | Cliente não autenticado, comando não permitido ou capacidade desligada. |
| `E_BUSY` | Mutex do Zelador ocupado ou outro job incompatível em andamento. |
| `E_INTERACTIVE_REQUIRED` | A operação precisa de interação local (ex.: UAC/`runas` do WAMP). |
| `E_VALIDATION` | Argumento inválido, caminho fora da raiz ou esquema violado. |
| `E_TIMEOUT` | Prazo expirado antes do início ou durante a operação. |
| `E_UNAVAILABLE` | Recurso ausente (tela, clipboard, WAMP, VS Code, monitor). |
| `E_IO` | Falha de leitura/escrita, disco cheio ou permissão negada. |
| `E_TOO_LARGE` | Arquivo ou mensagem acima do limite. |
| `E_VERSION` | Protocolo ou agente incompatível. |
| `E_INTERNAL` | Falha inesperada, com correlação para o log local. |

### 8.6 Feed de tela

- O painel pede `screen.stream.start` para **um** cliente (ou poucos); o servidor repassa.
- O cliente captura a cada `1000/fps` ms, redimensiona para `maxWidth` (padrão 1280), codifica
  JPEG (qualidade padrão 55) e envia `screen.frame.meta` + frame binário.
- O cliente mantém **no máximo um frame em voo**: só captura o próximo após `screen.frame.ack`
  ou quando o buffer local está abaixo do limite. Se o encode demorar mais que a janela, o frame
  é descartado, nunca enfileirado.
- O servidor guarda somente o **último** frame de cada cliente em memória e o distribui aos
  navegadores inscritos. Frames antigos são descartados; nada é gravado em disco por padrão.
- A transmissão para sozinha em `maxDurationMs` (padrão 120 s), ao fechar a aba/painel, ao
  desconectar ou por `screen.stream.stop`. O painel pode renovar enquanto o professor observa.
- Vários espectadores do mesmo cliente recebem o mesmo último frame; não multiplicam a captura.
- Capturas salvas (`screen.capture`) são uma ação explícita e separada do feed.

### 8.7 Transferência de arquivos

Fluxo básico (servidor → cliente; o inverso é simétrico):

```text
Servidor                                  Cliente
  │── file.offer {transferId, name, size, sha256, chunkSize, root} ──▶│
  │◀─ file.accept {transferId, offset} ───────────────────────────────│
  │── file.chunk.meta + binário ──────────────────────────────────────▶│
  │◀─ file.ack {transferId, receivedBytes} ───────────────────────────│
  │── ... (próximo chunk) ...                                          │
  │── file.complete {transferId, sha256} ────────────────────────────▶│
  │◀─ file.done {transferId, verified} ───────────────────────────────│
```

Regras:

- Chunk padrão de 256 KiB; máximo de 1 MiB por frame; arquivo máximo padrão de 2 GiB
  (configurável).
- Retomada pelo último offset confirmado; o receptor grava em `.part` e renomeia atômicamente
  depois da verificação SHA-256.
- Uma transferência por cliente por vez (duas se forem direções opostas); o excedente espera
  em fila com prazo.
- Caminhos são **relativos a uma raiz lógica** (`inbox`, `outbox`, `work`, `results`, `logs`).
  O servidor nunca envia caminho absoluto; o cliente resolve contra raízes permitidas.
- Rejeitar `..`, caminhos canônicos fora da raiz, links simbólicos/reparse points e entradas
  maliciosas de zip (zip slip). Extração sempre em diretório temporário e depois move.
- O servidor guarda os arquivos por cliente/sessão em `data/sessions/<id>/clients/<clientId>/`.
- Progresso, cancelamento e erro são mensagens próprias; um cancelamento remove o `.part`.

### 8.8 Área de transferência

- `clipboard.get` retorna texto (v1), tamanho e flag de truncamento; limite padrão 64 KiB.
  Imagens podem entrar como formato opcional em fase posterior.
- O cliente exige uma thread STA; se não tiver, responde `E_UNAVAILABLE` em vez de falhar em silêncio.
- O servidor exibe o conteúdo com prazo (padrão 60 s) e botão de copiar; **não grava o conteúdo
  em disco**. A auditoria registra que houve leitura, cliente, horário e tamanho, nunca o texto.
- `clipboard.set` (se aprovado) exige confirmação explícita no painel e mostra um aviso no cliente.
- O cliente mostra um indicador discreto enquanto a leitura está em andamento.

### 8.9 Alertas

O cliente empurra eventos estruturados; o servidor persiste e o painel exibe.

```json
{
  "v": 1,
  "id": "msg-...",
  "type": "alert",
  "ts": "2026-12-11T14:10:00Z",
  "payload": {
    "alertId": "alt-...",
    "severity": "warning",
    "source": "monitor",
    "code": "device_connected",
    "title": "Dispositivo externo conectado",
    "detail": "USB Mass Storage: SanDisk",
    "occurredAt": "2026-12-11T14:09:58Z",
    "evidence": { "monitorSessionId": "3f9a1c07b2de" }
  }
}
```

| Campo | Valores |
|---|---|
| `severity` | `info`, `warning`, `critical` |
| `source` | `monitor`, `llm-monitor`, `agent`, `zelador` |
| `code` | Código curto e estável (ex.: `device_connected`, `watched_process_discovered`, `coverage_gap`, `monitor_error`, `workflow_failed`, `disconnected`). |
| `detail` | Texto curto, sem dados sensíveis desnecessários. |
| `evidence` | Referências (ids, caminhos relativos), não o payload completo. |

O servidor deduplica eventos equivalentes em uma janela curta, mantém o não lido em destaque e
permite reconhecer/exportar. O monitor LLM futuro usa o mesmo `type: "alert"`; nenhuma mudança
de protocolo é necessária.

### 8.10 Versionamento e limites

- `PROTOCOL_VERSION` inteiro e independente da versão do produto.
- `hello` negocia capacidades; o servidor nunca envia comando que o cliente não declarou.
- Limites de conexão, tamanho, taxa e concorrência são configuráveis e aplicados por conexão
  e por cliente.
- Mensagens desconhecidas são ignoradas com erro estruturado, sem derrubar a conexão, exceto
  violação de esquema ou de tamanho.
- Campos novos são opcionais por padrão; remoção ou mudança de semântica exige nova versão.

## 9. Funcionalidades

Cada requisito funcional abaixo é rastreável e tem critérios de aceite. A numeração é a
referência para a implementação futura.

### RF-01 — Servidor e entrega do cliente

**Comportamento:** o professor inicia o servidor, o painel mostra o endereço (todas as IPv4 da
LAN) e a página de download entrega o pacote do cliente com versão e hash.

**Regras:**

- Bind padrão em `0.0.0.0:8443` (TLS) ou `127.0.0.1` no primeiro uso até a senha ser definida.
- Firewall do Windows: instrução clara para permitir a porta na rede privada uma vez.
- O endereço pode ser copiado e mostrado como QR code.
- Sem internet: a página é servida inteiramente pelo servidor.

**Aceite:** em uma máquina limpa da LAN, abrir `https://IP:porta`, baixar o pacote e conferir o
SHA-256 exibido; o painel não abre sem login.

### RF-02 — Pareamento e identidade do cliente

**Comportamento:** ao executar, o cliente pede o endereço do servidor, conecta, aparece como
pendente e só opera depois da aprovação. O professor pode revogar a máquina.

**Regras:**

- Credencial por dispositivo, DPAPI no cliente, hash no servidor.
- Nome de exibição inicial = nome da máquina; cor atribuída pelo servidor.
- Revogação imediata e reconexão recusada.
- O cliente mostra "Conectado a `<servidor>`" na bandeja.

**Aceite:** um cliente não aprovado não recebe comandos; após aprovação, reconecta sozinho após
reinício do cliente; após revogação, volta à tela de pareamento.

### RF-03 — Controle individual e broadcast

**Comportamento:** o painel envia comandos a um cliente selecionado ou a todos/selecionados,
mostra progresso e resultado por cliente e mantém histórico.

**Regras:**

- Comandos destrutivos exigem confirmação com a contagem de alvos.
- `agent.quit`, `clipboard.set` e afins não entram no broadcast por padrão.
- Resultados agregados por `batchId`; falha de um cliente não aborta os demais.
- Cliente offline fica `queued` por TTL curto e expira com registro.

**Aceite:** broadcast de `sys.info` em 30 clientes retorna 30 resultados; desligar um cliente no
meio mostra `offline` para ele e sucesso para os demais.

### RF-04 — Renomear clientes

**Comportamento:** o professor edita o nome de exibição no painel; o nome persiste, aparece na
lista, nos overlays e na bandeja do cliente.

**Regras:**

- 1–40 caracteres, sem caracteres de controle; espaços nas pontas removidos.
- Duplicados são permitidos com aviso, ou sufixo automático ` (2)` se o professor escolher.
- O nome da máquina continua visível como `hostname`; renomear não altera o SO.
- Renomear é auditado e não exige o cliente online (aplica na próxima conexão).

**Aceite:** renomear, fechar e reabrir o painel mantém o nome; o overlay de healthcheck mostra o
nome novo.

### RF-05 — Healthcheck com sinal visual

**Comportamento:** o professor pede healthcheck de um cliente ou de todos. O cliente testa a
conexão e mostra na tela uma identidade visual (nome + cor) que o professor associa à linha do
painel.

**Regras:**

- Overlay sempre no topo, click-through, em todos os monitores, com borda colorida e cartão
  central com o nome; duração padrão 5 s; auto-dismiss e `identity.hide`.
- A cor é única por cliente na sessão, vinda de uma paleta de alto contraste, e aparece também
  como chip no painel. O nome acompanha a cor (nunca só cor).
- Checks reportados: ida e volta WS, desvio de relógio, tela, clipboard, raízes de arquivo,
  runtime do Zelador, monitor e WAMP (quando aplicável).
- No broadcast de healthcheck, o painel mostra a grade nome/cor para o professor mapear as
  máquinas fisicamente.

**Aceite:** o overlay aparece na máquina correta, some sozinho, não bloqueia cliques e a cor do
painel corresponde à da tela.

### RF-06 — Transferência de arquivos nos dois sentidos

**Comportamento:** o professor arrasta uma pasta/arquivo para o painel e envia ao cliente; também
solicita arquivos do cliente (projeto, logs, monitor) e os recebe na máquina do servidor.

**Regras:**

- Manifesto com SHA-256 por arquivo; progresso, pausa/cancelamento e retomada.
- Envio de pasta = zip criado no servidor, extraído com segurança no cliente.
- Coleta = zip por cliente no servidor, com manifesto.
- Raízes permitidas no cliente configuradas localmente; o servidor não amplia isso.
- Nunca sobrescrever fora do diretório da transferência; conflito vira sufixo ou erro claro.

**Aceite:** enviar 100 MB, cancelar na metade, retomar e obter hash idêntico; tentativa de `..`
é recusada e auditada.

### RF-07 — Execução remota dos fluxos do Zelador

**Comportamento:** o professor configura a sessão no painel (mesmas opções do `settings.json`) e
dispara **Preparar** ou **Encerrar** em um cliente ou em todos.

**Regras:**

- O cliente reutiliza `SessionApp.Core.ps1` (validação, plano de lançamento, ambiente canônico)
  e executa os mesmos `setup_session.bat` / `finish_session.bat`.
- A configuração chega como um `profile` validado; nada é passado por linha de comando.
- Mutex `Local\Zelador.Native` respeitado; se ocupado, `E_BUSY` com mensagem clara.
- A pasta da prova é enviada por transferência de arquivos e apontada como `sourceFolder`.
- No encerramento, o destino é a inbox do cliente; o upload acontece **antes** da limpeza final.
- Logs e etapas são transmitidos em tempo real; o resultado final lista cada etapa.
- `startWamp` com `runas` interativo pode exigir `E_INTERACTIVE_REQUIRED` (ver seção 14).

**Aceite:** preparar uma prova PHP de ponta a ponta em uma máquina do laboratório e encerrar,
recebendo projeto + relatório do monitor com os mesmos arquivos que o modo USB produziria.

### RF-08 — Capturas de tela pontuais

**Comportamento:** o professor clica em **Capturar** e o servidor salva a imagem no diretório da sessão, com metadados.

**Regras:**

- Captura de todos os monitores (virtual screen) por padrão, com opção de monitor específico.
- JPEG por padrão (qualidade configurável) ou PNG sob demanda; largura máxima configurável.
- Nome `YYYYMMDD-HHmmss-<cliente>.jpg`, índice com cliente, timestamp, tamanho e hash.
- Indicador no cliente durante a captura.
- Galeria no painel com abrir, baixar e apagar.

**Aceite:** a captura salva abre no painel e corresponde à tela no momento do clique; apagar remove o arquivo e o índice.

### RF-09 — Feed ao vivo (janela de poll de 0,5 s)

**Comportamento:** o professor abre a aba **Tela** de um cliente e vê o feed descartável; pode
iniciar, parar e salvar um snapshot.

**Regras:**

- Padrão 2 fps (0,5 s), configurável de 1 a 5 fps; largura máxima e qualidade limitadas.
- Um frame em voo; frames atrasados são descartados (nunca fila crescente).
- Nada é persistido; o servidor guarda só o último frame em memória.
- Encerra por timeout (120 s), ao fechar a aba, ao desconectar ou por comando.
- Indicador visível no cliente enquanto ativo.
- Vários espectadores do mesmo cliente compartilham um único stream.

**Aceite:** feed de 30 s a 2 fps mantém latência percebida baixa, sem crescimento de memória, e
para sozinho ao fechar a aba.

### RF-10 — Alertas do monitor

**Comportamento:** eventos do monitor (`watched_process_discovered`, `watched_process_gone`, `device_connected`, `coverage_gap`, `monitor_error`, `session_start`, `session_end`) viram alertas no painel, com filtros por cliente, severidade e tipo.

**Regras:**

- O cliente acompanha o JSONL ativo do monitor e envia eventos novos; no encerramento envia o export.
- Deduplicação por cliente + código + janela curta.
- Inbox com não lidos, reconhecer, abrir detalhe e exportar.
- Fontes futuras (`llm-monitor`) usam o mesmo esquema.
- O alerta não substitui o log original: o painel sempre aponta para o arquivo exportado.

**Aceite:** conectar um pendrive durante a sessão gera um alerta `device_connected` no painel em menos de 5 s, com o mesmo dispositivo e horário do log do monitor.

### RF-11 — Área de transferência

**Comportamento:** o professor pede **Ler clipboard** no detalhe do cliente e recebe o texto atual, com prazo e botão de copiar.

**Regras:**

- Texto apenas na v1; limite de 64 KiB; truncamento sinalizado.
- Conteúdo nunca é gravado em disco; a auditoria registra só metadados.
- Expira do painel após 60 s; pode ser descartado manualmente.
- Indicador no cliente; sem leitura automática ou periódica.
- `clipboard.set` fora da v1; se entrar, com confirmação dupla.

**Aceite:** copiar um texto na máquina do aluno e lê-lo no painel; verificar que o texto não aparece nos arquivos de log e que a entrada expira.

### RF-12 — Painel, logs e auditoria

**Comportamento:** todo comando, pareamento, rename, transferência, captura, leitura de clipboard
e mudança de configuração gera um evento de auditoria consultável.

**Regras:**

- Auditoria em JSONL append-only com `prevHash`/`hash` encadeados (detecção de edição).
- Filtros por ator, cliente, tipo e período; exportar.
- Logs técnicos rotativos, sem segredos (token, senha, conteúdo de clipboard).
- O painel informa claramente quando um cliente está offline, ocupado ou sem capacidade.

**Aceite:** todas as ações do roteiro de teste aparecem na auditoria com ator e alvo corretos; apagar uma linha do arquivo é detectável pela cadeia de hash.

## 10. Painel (dashboard)

### 10.1 Telas

| Tela | Conteúdo |
|---|---|
| **Primeiro uso** | Definir senha do operador, nome do servidor, escolher interface de rede e porta; só acessível localmente ou com token de setup impresso no console. |
| **Login** | Senha, limite de tentativas, sessão segura. |
| **Sessão** | Iniciar/encerrar sessão, nome da prova, endereço + QR, modo de pareamento, resumo de clientes. |
| **Clientes** | Grid/lista, pendentes, online/offline, busca, filtros, seleção, ações rápidas. |
| **Detalhe do cliente** | Visão geral, comandos, arquivos, tela, alertas, clipboard, logs. |
| **Broadcast** | Composer com paleta de comandos, formulário de argumentos, alvos e confirmação. |
| **Alertas** | Inbox com severidade, filtros, reconhecer e exportar. |
| **Capturas** | Galeria por cliente/sessão, abrir, baixar, apagar. |
| **Configurações** | Perfil da sessão, rede, TLS, retenção, limites, exportação. |
| **Auditoria** | Linha do tempo filtrável e verificação da cadeia. |

### 10.2 Diretrizes de UI

- Reaproveitar a identidade visual do Zelador (paleta Pine/Green/Paper/Putty do `App.xaml`),
  com tipografia legível e alto contraste.
- Estado nunca depende só de cor: texto do estado + ícone + cor.
- Ações destrutivas sempre mostram alvo(s) e exigem confirmação; undo não existe.
- O painel funciona em tela de notebook (1280×720) e é utilizável em tablet.
- Acessibilidade: foco visível, atalhos documentados, sem animações obrigatórias.
- Sem framework de front-end obrigatório: HTML/CSS/JS vanilla servido localmente (zero build,
  sem CDN na prova). Bibliotecas, se necessárias, são vendorizadas.

### 10.3 Estados vazios e de erro

- Nenhum cliente conectado → instrução de como conectar + endereço.
- Nenhuma sessão → botão iniciar.
- Cliente offline → última vez visto e comandos pendentes.
- Sem permissão/capacidade → explicação do porquê e como resolver (ex.: clipboard exige STA).
- Servidor sem TLS → aviso claro, não bloqueio silencioso.

## 11. Modelo de dados e armazenamento

### 11.1 Estrutura em disco

```text
data/
├── server.json                         # identidade, fingerprint TLS, senha hash
├── session.json                        # sessão ativa (nome, início, configuração)
├── audit.jsonl                         # auditoria encadeada
├── tls/
│   └── server.pfx                      # certificado autoassinado (protegido)
├── clients/
│   └── <clientId>/
│       ├── client.json                 # nome, cor, hostname, usuário, tokenHash, estado
│       ├── commands.jsonl
│       ├── alerts.jsonl
│       └── clipboard.jsonl             # somente metadados
└── sessions/
    └── <sessionId>/
        ├── session.json
        ├── clients/
        │   └── <clientId>/
        │       ├── inbox/             # servidor → cliente
        │       ├── outbox/            # cliente → servidor
        │       ├── screenshots/
        │       └── logs/
        └── export/                    # zips gerados pelo professor
```

### 11.2 Entidades

| Entidade | Campos principais |
|---|---|
| `Session` | id, nome, início/fim, status, perfil Zelador, URL do servidor, modo de pareamento |
| `Client` | id, displayName, cor, hostname, usuário, SO, versão, tokenHash, capacidades, raízes, pareadoEm, últimoVisto, estado, revogadoEm |
| `PairingRequest` | id, clientId proposto, hostname, usuário, IP, versão, criadoEm, expiraEm, status, aprovadoPor |
| `Command` | id, batchId, clientId, nome, args, estado, idempotencyKey, criadoEm, enviadoEm, fim, resultado/erro |
| `Job` | commandId, etapa, progresso, logRef, resultado por etapa (prepare/finish) |
| `FileTransfer` | id, clientId, direção, nome, bytes, sha256, estado, offsetConfirmado, caminho |
| `Screenshot` | id, clientId, capturadoEm, largura/altura, formato, bytes, sha256, caminho, origem |
| `Alert` | id, clientId, ocorridoEm, severidade, fonte, código, título, detalhe, evidência, reconhecido |
| `ClipboardRead` | id, clientId, solicitadoEm, expiraEm, formatos, tamanho, ator (sem conteúdo) |
| `AuditEvent` | id, ts, ator, ação, alvo, resumo, prevHash, hash |

### 11.3 Retenção e exportação

| Dado | Padrão | Observação |
|---|---|---|
| Frames ao vivo | memória apenas | Nunca gravados. |
| Capturas salvas | junto da sessão | Apagadas com a sessão ou pelo professor. |
| Arquivos de prova/resultados | até exportar ou encerrar | Sensíveis; controlar acesso. |
| Alertas e comandos | junto da sessão | Metadados operacionais. |
| Conteúdo de clipboard | nunca | Só metadados por 24 h em memória/disco mínimo. |
| Auditoria | 90 dias | Metadados, sem conteúdo sensível. |
| Sessão encerrada | 7 dias após encerrar (configurável) | Exportar antes de expirar. |

A exportação gera um zip por sessão com manifesto, resultados, alertas, auditoria e capturas
selecionadas, opcionalmente protegido por senha. O professor decide o que levar.

## 12. Configuração

### 12.1 Servidor (`config/server.json` do pacote Remote)

```json
{
  "version": 1,
  "serverName": "Zelador Remote — Laboratório 3",
  "bind": { "address": "0.0.0.0", "port": 8443 },
  "tls": { "enabled": true, "certificate": "data/tls/server.pfx" },
  "dashboard": { "passwordHash": "pbkdf2-sha256$...", "sessionMinutes": 480, "maxLoginAttempts": 5 },
  "pairing": { "mode": "approval", "codeTtlMinutes": 5, "maxPending": 64 },
  "limits": {
    "maxClients": 100,
    "maxTextBytes": 262144,
    "maxFileBytes": 2147483648,
    "streamFps": 2,
    "streamMaxWidth": 1280
  },
  "storage": { "dataDir": "data" },
  "retention": { "sessionDays": 7, "auditDays": 90, "clipboardSeconds": 60 }
}
```

### 12.2 Cliente (`%LOCALAPPDATA%\ZeladorRemote\client.json`)

```json
{
  "version": 1,
  "serverUrl": "wss://192.168.0.10:8443/ws/client",
  "serverFingerprintSha256": "AB:CD:...",
  "clientId": "cli-...",
  "credential": "dpapi:AQAAANCMnd8BFdERjHoAwE/Cl+sBAAAA...",
  "displayName": "LAB-04",
  "capabilities": { "screen": true, "clipboard": true, "files": true },
  "fileRoots": ["C:\\wamp64\\www", "C:\\Users\\aluno\\Documents\\Zelador"],
  "logLevel": "info"
}
```

O campo `credential` é um blob DPAPI em base64, nunca o token em claro. O cliente recusa
iniciar se o arquivo estiver corrompido ou se a credencial não puder ser desprotegida; oferece
reparar apagando o estado local e pareando de novo.

### 12.3 Precedência

1. Configuração explícita do servidor.
2. Perfil da sessão definido no painel.
3. Padrões documentados.

O perfil da sessão usa o **mesmo esquema e a mesma validação** do `config/settings.json` do
Zelador (16 chaves). O servidor guarda o perfil; o cliente valida de novo antes de executar.

## 13. Segurança e privacidade

### 13.1 Modelo de ameaças

| Ameaça | Vetor | Impacto | Mitigação |
|---|---|---|---|
| Aluno abre o painel | Navegador na LAN | Controle da sala | Senha sem padrão, TLS, rate limit, bloqueio de primeiro uso remoto |
| Aluno baixa o cliente e tenta parear | Página aberta na LAN | Máquina não autorizada | Aprovação do professor, pendentes visíveis, limite e revogação |
| MITM na LAN | ARP spoofing/proxy | Roubo de senha, comandos falsos | TLS + pinning do certificado no cliente; painel com HTTPS |
| Cliente malicioso | Mensagens forjadas, payload gigante | DoS, corrupção, path traversal | Esquema estrito, limites, sandbox, servidor nunca executa conteúdo do cliente |
| Replay de comando | Captura de tráfego | Repetir preparação/limpeza | TLS, token por dispositivo, idempotência, deadline |
| Roubo de token | Acesso ao `client.json` | Impersonar máquina | DPAPI, revogação, rotação, escopo por clientId |
| Servidor comprometido | Senha fraca/malware | Acesso ao vocabulário remoto | Vocabulário fechado, sem shell, auditoria, indicador no cliente |
| Aluno mata o agente | Task Manager | Perda de controle | Estado offline visível; sem garantia de imposição; combinar com whitelist/rede |
| Vazamento de prova/resultados | Arquivos em disco | Fraude/privacidade | Retenção curta, acesso autenticado, exportação explícita, criptografia opcional |
| Falso positivo de antivírus | Agente remoto + tela + clipboard | Bloqueio da entrega | Assinatura, sem persistência, sem obfuscação, UI visível, reputação |
| Broadcast destrutivo acidental | Clique errado | Limpeza de muitas máquinas | Confirmação com contagem, preview de alvos, auditoria |
| Clipboard sensível | Senha do aluno | Vazamento | Leitura sob demanda, expira, não persiste, indicador |
| Captura de tela sem consentimento | Uso indevido | Privacidade | Indicador no cliente, política institucional, retenção curta |
| DoS no servidor | Muitas conexões/mensagens | Indisponibilidade | Limites, backpressure, fila com prazo, rate limit |

### 13.2 Autenticação

- **Painel:** senha definida no primeiro uso; hash PBKDF2-SHA256 (≥ 210 mil iterações) ou
  Argon2id quando disponível. Sem senha padrão. O primeiro uso só é aceito de `localhost` ou
  com token de setup exibido no console do servidor.
- **Sessão do painel:** cookie `HttpOnly`, `Secure` (com TLS), `SameSite=Strict`, 256 bits,
  idle de 8 h e absoluto de 12 h; CSRF token para mutações.
- **Rate limit:** login por IP e global, com recuo exponencial; erros genéricos.
- **Cliente:** token de 32 bytes por dispositivo, hash no servidor, DPAPI no cliente,
  comparação em tempo constante, revogação imediata.
- **Pareamento:** aprovação explícita ou código de 6 dígitos de curta duração.
- **Papéis:** v1 operador único; o esquema já grava `role` para uma futura co-operação.

### 13.3 Transporte

- TLS 1.2+; certificado autoassinado gerado no primeiro uso (SAN com hostname e IPv4 da LAN).
- O cliente fixa o SHA-256 do certificado (TOFU com exibição da fingerprint na primeira conexão).
- O painel no navegador mostra o aviso de certificado autoassinado uma vez; instruções claras.
- Bind restrito à LAN; nunca UPnP, nunca encaminhamento de porta, aviso se um IP público for escolhido.
- WS do painel valida `Origin`; WS do cliente exige token.

### 13.4 Autorização e execução

- Lista fechada de comandos por papel; esquema de argumentos validado nas duas pontas.
- Sem `Invoke-Expression`, sem concatenação de comando, sem interpretador livre.
- O cliente também valida: um comando fora da lista local é recusado mesmo vindo do servidor.
- Raízes de arquivo permitidas são configuradas **no cliente**; o servidor não as amplia.
- Comandos destrutivos exigem confirmação explícita e são auditados com os alvos.
- O servidor nunca executa código do cliente; só valida e encaminha.

### 13.5 Privacidade, transparência e LGPD

- **Finalidade:** administração e integridade de provas práticas. A instituição deve informar os
  alunos antes da prova e definir a base legal aplicável; este documento não é aconselhamento
  jurídico.
- **Minimização:** nada de câmera, microfone, keylogger, histórico de clipboard ou gravação
  contínua. Feed ao vivo é descartável; capturas são manuais.
- **Transparência:** aviso na primeira execução do cliente, ícone de bandeja permanente,
  indicador durante tela/clipboard, nome do servidor conectado.
- **Acesso:** só o operador autenticado; dados ficam na máquina do professor.
- **Retenção:** curta e configurável; exportação explícita; exclusão ao encerrar.
- **Sem modo oculto:** uma flag para esconder o agente do aluno não é prevista.
- **Dados de menores:** cuidado adicional; a instituição decide o que pode ser coletado.

### 13.6 Antivírus, assinatura e confiança

O conjunto "conecta na rede + executa comandos + captura tela + lê clipboard" é o que
antivírus chamam de comportamento de RAT. Isso não é um bug a esconder; é um risco a tratar:

- Assinar o executável do cliente e o do servidor (certificado de code signing).
- Submeter builds ao Microsoft Defender/SmartScreen para reputação.
- Não usar persistência, obfuscação, packing ou injeção.
- UI visível, hash exibido na página, documentação pública.
- Testar com Defender, Chrome/Edge e políticas de laboratório; documentar exclusões se a TI exigir.
- A política de execução do PowerShell pode bloquear o cliente; o launcher nativo deve assinar
  e chamar o script com `-ExecutionPolicy Bypass` (mesmo padrão do `bin/Zelador.cmd`).

## 14. Integração com o Zelador existente

| Peça atual | Uso no Remote |
|---|---|
| `native/SessionApp.Core.ps1` | Validação de configuração, `Get-SessionLaunchPlan`, `Get-SessionChildEnvironment`, geração de PAC. |
| `bin/setup_session.bat` / `finish_session.bat` | Executados pelo cliente com o mesmo ambiente canônico. |
| `bin/Monitor.ps1` + JSONL | Fonte dos alertas (processos, dispositivos, lacunas). |
| `bin/InternetWhitelist.ps1` | Precisa liberar o host do servidor como `DIRECT` no PAC. |
| `config/settings.json` (16 chaves) | Perfil da sessão remota, com a mesma semântica. |
| Mutex `Local\Zelador.Native` | Impede preparação local e remota simultâneas. |
| `scripts/release.sh` + `RUNTIME_FILES` | O Remote é um artefato separado; não entra no zip do USB. |
| `Zelador.exe` / `Zelador.cmd` | Bootstrap/fallback e possível instalador do cliente a partir do pendrive. |

### 14.1 Preparação remota

1. O professor escolhe a pasta da prova e o perfil no painel.
2. O servidor cria um pacote versionado (zip + manifesto SHA-256).
3. `file.push` leva o pacote à inbox do cliente; o cliente verifica e extrai em staging.
4. O professor dispara `zelador.prepare` com `sourceFolder` apontando para o staging.
5. O cliente adquire o mutex, monta o ambiente canônico e executa o `setup_session.bat`.
6. Progresso e logs sobem em tempo real; ao final, o resultado lista cada etapa e o estado do
   VS Code/WAMP/monitor.

### 14.2 Encerramento remoto

1. O professor dispara `zelador.finish` com `destinationFolder` na inbox do cliente.
2. O cliente executa o `finish_session.bat` e para o monitor.
3. O cliente empacota projeto + relatório do monitor e faz `file.pull` para o servidor.
4. O servidor verifica os hashes e marca a coleta como concluída.
5. Só então o cliente conclui a limpeza local e pode ser encerrado.

### 14.3 Cuidados de integração

- **WAMP/`runas`:** o `start_wamp.bat` usa `runas.exe /savecred`. Se a credencial não estiver
  salva na máquina do aluno, aparece um prompt local que o servidor não consegue preencher.
  O cliente deve detectar e devolver `E_INTERACTIVE_REQUIRED`, nunca travar para sempre.
- **Whitelist:** com `blockInternet` ligado, o host do servidor precisa ser `DIRECT` no PAC;
  caso contrário o próprio cliente perde a conexão. A implementação deve acrescentar o servidor
  automaticamente (ou validar a lista antes de aplicar).
- **Mutex:** se o aluno abriu o Zelador pelo pendrive, o job remoto recebe `E_BUSY`.
- **Handles no pendrive:** o agente roda de `%LOCALAPPDATA%` e não mantém CWD em pastas limpas.
- **Limpeza:** a ordem é sempre upload → verificação → limpeza; nunca limpar antes de garantir
  a coleta.
- **Monitor:** o cliente lê o JSONL ativo e o export final; o painel nunca depende de um caminho
  fixo do pendrive.

## 15. Requisitos não-funcionais

| ID | Requisito | Meta |
|---|---|---|
| RNF-01 | Escala | 40–60 clientes típicos; teto configurável de 100. |
| RNF-02 | Latência de comando | Ida e volta < 1 s na LAN para comandos curtos. |
| RNF-03 | Feed ao vivo | 2 fps por cliente observado; 5 streams simultâneos em um notebook comum. |
| RNF-04 | Transferência | 100 MB em < 60 s em LAN Gigabit; hash sempre verificado. |
| RNF-05 | Robustez | Reconexão após queda do servidor ou do cliente; retomada de transferência. |
| RNF-06 | Compatibilidade | Cliente Windows 10/11 x64 com PowerShell 5.1; servidor Windows/macOS/Linux (proposta .NET). |
| RNF-07 | Portabilidade | Servidor e cliente executáveis sem instalador; dados em pasta relativa. |
| RNF-08 | Segurança | TLS, token por dispositivo, vocabulário fechado, sandbox de arquivos, auditoria. |
| RNF-09 | Privacidade | Sem persistência de frames/clipboard; retenção configurável. |
| RNF-10 | Usabilidade | Aluno consegue baixar e conectar com instruções de uma página; professor opera em 1280×720. |
| RNF-11 | Manutenibilidade | Protocolo documentado, testes automatizados, módulos separados. |
| RNF-12 | Resiliência a AV | Build assinado, sem persistência/obfuscação, documentação de exclusões. |

## 16. Stack proposta e estrutura de código

### 16.1 Stack

| Componente | Proposta | Alternativas e motivo |
|---|---|---|
| Servidor | **.NET 8 / ASP.NET Core (Kestrel + WebSockets)**, binário self-contained | PowerShell + `HttpListener` é possível, mas exige reserva de URL/acesso admin e sofre com concorrência; Node exigiria runtime. |
| Painel | HTML/CSS/JS vanilla, sem build, servido localmente | React/Vite adicionaria toolchain e dependência de build; o painel é simples. |
| Cliente (MVP) | **PowerShell 5.1 + launcher nativo** (padrão do `Zelador.exe`) | É o único runtime garantido no laboratório e mantém o estilo do repo. Se AV/estabilidade exigirem, migrar para C# WinForms/WPF mantendo o mesmo protocolo. |
| Protocolo | JSON sobre WSS + frames binários | Simples de depurar, versionável e implementável em PS ou C#. |
| Testes | Pester (PS) + xUnit (servidor) + cliente falso headless | Cobre unidade, integração e carga. |
| Armazenamento | Arquivos JSON/JSONL + diretórios por sessão | Sem banco embutido; escala de sala não justifica SQLite. Reavaliar se necessário. |

A escolha de linguagem é reversível porque o **protocolo** é a interface. A v1 pode ser um
protótipo em PowerShell e o hardening migrar partes sem quebrar o contrato.

### 16.2 Estrutura proposta no repositório

```text
remote/
├── README.md                 # como rodar, buildar e testar o Remote
├── server/                   # servidor (proposta .NET)
├── client/                   # agente + UI mínima
├── dashboard/                # HTML/CSS/JS estático
├── protocol/
│   ├── PROTOCOL.md           # catálogo de mensagens e esquemas
│   └── schemas/              # JSON Schema por mensagem
├── config/
│   └── server.example.json
└── tests/
    ├── fake-client/          # cliente headless para integração/carga
    └── ...
```

O diretório `remote/` **não** faz parte do zip do USB e não deve entrar em `RUNTIME_FILES`.
O release do Remote é um artefato separado (servidor + página + pacote do cliente), idealmente
publicado junto, mas com script próprio.

## 17. Fases de implementação

| Fase | Escopo | Entregável | Critério de saída |
|---|---|---|---|
| **0 — Fundação** | Protocolo v0, esquema das mensagens, servidor WS de eco, cliente falso, modelo de ameaças e decisões de stack. | `remote/protocol` + protótipo que conecta e troca mensagens. | Dois clientes falsos conectam, enviam hello/heartbeat e recebem comando; testes de esquema passam. |
| **1 — MVP de controle** | Painel com login, página de download, pareamento por aprovação, rename, healthcheck visual, comandos `sys.info`/`identity.*`, broadcast, auditoria básica. | Servidor + painel + cliente mínimo. | 30 clientes falsos aparecem, são renomeados, recebem broadcast e o healthcheck acende a identidade correta. |
| **2 — Fluxos do Zelador** | Perfil da sessão, push do pacote da prova, `zelador.prepare`/`finish`, logs/progresso, mutex, integração com a whitelist e o monitor. | Preparação e encerramento remotos ponta a ponta. | Uma prova PHP prepara e encerra em máquina real, com projeto + monitor recolhidos e hash conferido. |
| **3 — Arquivos e alertas** | Transferência bidirecional robusta (retomada, hash, sandbox), inbox de alertas do monitor. | Coleta e envio confiáveis. | Transferência de 1 GB retomada após queda; alerta de pendrive chega ao painel. |
| **4 — Tela e clipboard** | Captura pontual, feed ao vivo com backpressure, galeria, leitura de clipboard com prazo e indiçadores no cliente. | Visibilidade em tempo real. | 5 streams simultâneos estáveis; nenhum frame/clipboard persistido; indicador visível. |
| **5 — Hardening** | TLS + pinning, assinatura, limites, retenção/exportação, testes de segurança e carga, documentação e release. | Versão utilizável no laboratório. | Checklist de segurança e E2E de 40 clientes passa; AV/SmartScreen documentados. |
| **6 — Opcional** | Grupos/turmas, múltiplos operadores, descoberta mDNS, auto-update assinado, conta em nuvem/relay. | Evolução conforme demanda. | Só com necessidade real. |

## 18. Testes e critérios de aceite

### 18.1 Unidade

- Envelope: serializar/desserializar, campos obrigatórios, versão, tamanho.
- Esquema por mensagem: rejeitar tipos, campos desconhecidos obrigatórios, números inválidos.
- Sandbox de caminhos: `..`, absoluto, drive relativo, UNC, symlink, reparse point, zip slip.
- Autorização: comando fora da lista, cliente não pareado, token revogado, papel sem permissão.
- Retenção e expurgo; cadeia de auditoria.
- Cache de idempotência; máquina de estados de comando.

### 18.2 Integração

- 100 clientes falsos: heartbeat, broadcast, desconexão e reconexão.
- Servidor reinicia no meio de um comando: cliente reconecta, comando pendente não duplica a preparação.
- Transferência com queda de rede: retoma do offset e hash final.
- Dois jobs concorrentes no mesmo cliente: segundo recebe `E_BUSY`.
- Stream com cliente lento: frames descartados, memória estável.
- Revogação durante stream/transferência: encerra imediatamente.

### 18.3 Segurança

- Sem senha no primeiro uso remoto: painel não abre.
- Força bruta de login e de código: bloqueio e limites.
- Cliente com token errado/revogado: recusado.
- Cliente malicioso: payload gigante, JSON profundo, comando não permitido, caminho absoluto, campos a mais.
- CSRF e origem WS: recusados.
- Certificado trocado: cliente alerta e não conecta sem confirmação.
- Auditoria: tentativa de editar linha é detectada.

### 18.4 Manual (laboratório Windows)

- [ ] Página de download acessível em outra máquina; painel exige login.
- [ ] Cliente baixa, executa, pede endereço, pareia e aparece no painel.
- [ ] Rename reflete no painel e no overlay.
- [ ] Healthcheck individual e em todos: cor/nome corretos, overlay click-through e auto-dismiss.
- [ ] Broadcast de `sys.info`: todos respondem; um offline é marcado.
- [ ] Preparar prova com WAMP/MySQL/VS Code; encerrar e recolher resultados.
- [ ] Whitelist ligada: o cliente continua conectado.
- [ ] Transferir pasta de 100 MB e retomar após cancelar.
- [ ] Capturar tela e salvar; feed ao vivo de 30 s; clipboard; conferir que nada disso ficou em log.
- [ ] Monitor: plugar pendrive e abrir Ollama; alertas aparecem.
- [ ] Revogar cliente: conexão cai e ele não reconecta.
- [ ] Reiniciar servidor e cliente: reconexão sem novo pareamento.

## 19. Riscos e mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Falso positivo de AV/SmartScreen | Alta | Cliente não roda na prova | Assinatura, reputação, UI visível, sem persistência; testar antes; exclusões da TI documentadas |
| Aluno encerra o agente | Alta | Perda de visibilidade daquela máquina | Estado offline visível, alerta; combinar com whitelist de internet e isolamento de rede |
| WAMP/`runas` interativo trava a preparação | Média | Job pendurado | Detectar `E_INTERACTIVE_REQUIRED`, timeout, orientar credenciais salvas ou pular WAMP |
| Whitelist corta o servidor | Média | Cliente cai no meio da prova | Incluir o servidor no PAC automaticamente e validar antes de aplicar |
| Feed de tela sobrecarrega a rede/CPU | Média | Lentidão | fps/largura/qualidade limitados, um frame em voo, descarte, poucos streams simultâneos |
| Cliente PS1 lento para capturar/encodar | Média | Feed irregular | Runspace dedicada, descarte de frames; se persistir, migrar captura para C# |
| Path traversal / zip slip | Baixa | Escrita fora da sandbox | Canonicalização, raízes, sem links, extração segura, testes |
| Servidor exposto sem TLS | Média | Senha/dados sniffáveis | TLS padrão, pinning, aviso se desligado |
| Perda de dados da prova | Baixa | Prejuízo ao aluno | Upload verificado antes da limpeza, hash, exportação, cópia local no cliente até ack |
| Broadcast destrutivo acidental | Baixa | Limpeza em massa | Confirmação com contagem, preview, auditoria, sem undo |
| Complexidade de manter duas stacks | Média | Custo de desenvolvimento | Protocolo primeiro, protótipo PS, migração incremental |
| Certificado autoassinado assusta | Alta | Professor não usa TLS | Instruções claras, fingerprint, opção consciente de HTTP só em LAN isolada |
| Privacidade/legal | Média | Questionamento institucional | Transparência, minimização, retenção, política da instituição |

## 20. Decisões pendentes e perguntas abertas

1. **Stack final do servidor:** .NET (recomendado), PowerShell + `HttpListener` (protótipo) ou
   outra? Onde o servidor roda por padrão: notebook do professor, VM da escola ou pendrive?
2. **Cliente:** PowerShell + launcher no MVP e migrar para C# depois, ou já começar em C#?
3. **TLS:** obrigatório por padrão ou opcional em LAN isolada? Como distribuir a fingerprint
   do certificado sem fricção?
4. **Pareamento:** aprovação no painel (recomendado) ou código de 6 dígitos por padrão?
5. **Persistência do agente:** só na sessão do usuário ou instalar como tarefa/serviço uma vez
   com a TI? A v1 assume sessão do usuário.
6. **Clipboard:** só texto ou imagem também? `clipboard.set` entra em qual fase?
7. **Streams simultâneos:** quantos o professor realmente precisa ver ao mesmo tempo? Isso
   define limites e layout.
8. **Retenção e LGPD:** qual é a política da instituição para capturas e resultados? Quem
   exclui os dados ao final?
9. **Múltiplos operadores:** um professor basta ou há co-professor/monitor?
10. **Descoberta do servidor:** endereço manual basta ou mDNS/QR é necessário desde a v1?
11. **Assinatura de código:** a instituição tem certificado? Se não, como lidar com SmartScreen?
12. **Nome e distribuição:** "Zelador Remote" como artefato separado no mesmo repo ou repositório
    próprio depois que estabilizar?

## 21. Glossário

| Termo | Definição |
|---|---|
| **Servidor** | Processo na máquina do professor que serve painel/download, autentica e roteia. |
| **Cliente / agente** | Programa executado na máquina do aluno que conecta e obedece ao vocabulário. |
| **Painel / dashboard** | Aplicação web no navegador do professor. |
| **Pareamento (pairing)** | Ato de autorizar uma máquina e emitir uma credencial por dispositivo. |
| **Sessão** | Conjunto de clientes, arquivos, comandos e alertas de uma prova. |
| **Comando** | Mensagem de controle com nome fechado e argumentos validados. |
| **Job** | Execução longa de um fluxo do Zelador (`prepare`/`finish`) com progresso e resultado. |
| **Broadcast** | Envio do mesmo comando a vários clientes, com resultados agregados. |
| **Batch** | Agrupamento de comandos filhos de um broadcast. |
| **Feed ao vivo** | Transmissão descartável de frames de tela a uma janela de poll. |
| **Captura / snapshot** | Imagem de tela salva explicitamente em disco. |
| **Alerta** | Evento estruturado do monitor ou de outra fonte, persistido no painel. |
| **Inbox / outbox** | Diretórios de arquivos recebidos pelo cliente / enviados pelo cliente. |
| **Whitelist** | Lista de hosts permitidos quando o corte de internet do Zelador está ligado. |

## Anexo A — Exemplos de mensagens

### A.1 `hello`

```json
{
  "v": 1,
  "id": "msg-001",
  "type": "hello",
  "ts": "2026-12-11T14:00:00Z",
  "payload": {
    "agentVersion": "0.1.0",
    "protocolVersion": 1,
    "machineName": "LAB-04",
    "userName": "aluno",
    "os": "Windows 11 23H2",
    "capabilities": ["screen", "clipboard", "files", "zelador", "monitor"],
    "nonce": "b7d1..."
  }
}
```

### A.2 `pair.request` / `pair.ok`

```json
{
  "v": 1,
  "id": "msg-002",
  "type": "pair.request",
  "ts": "2026-12-11T14:00:01Z",
  "payload": { "code": null, "fingerprint": "sha256:..." }
}
```

```json
{
  "v": 1,
  "id": "msg-003",
  "type": "pair.ok",
  "ts": "2026-12-11T14:00:20Z",
  "reply_to": "msg-002",
  "payload": { "clientId": "cli-01J...", "token": "base64url...", "serverName": "Laboratório 3" }
}
```

### A.3 `command` / `command.result`

```json
{
  "v": 1,
  "id": "msg-010",
  "type": "command",
  "ts": "2026-12-11T14:02:11Z",
  "payload": {
    "commandId": "cmd-01J...",
    "name": "sys.healthcheck",
    "idempotencyKey": "hc-2026-12-11-1402",
    "deadline": "2026-12-11T14:02:41Z",
    "args": { "showIdentity": true, "durationMs": 5000, "label": "LAB-04", "color": "#D1495B" }
  }
}
```

```json
{
  "v": 1,
  "id": "msg-011",
  "type": "command.result",
  "ts": "2026-12-11T14:02:12Z",
  "reply_to": "msg-010",
  "payload": {
    "commandId": "cmd-01J...",
    "status": "succeeded",
    "durationMs": 820,
    "data": {
      "rttMs": 14,
      "clockSkewMs": -120,
      "identityShownAt": "2026-12-11T14:02:11.9Z",
      "checks": { "ws": "ok", "screen": "ok", "clipboard": "ok", "files": "ok", "zelador": "ok", "monitor": "ok" }
    }
  }
}
```

### A.4 `alert`

```json
{
  "v": 1,
  "id": "msg-020",
  "type": "alert",
  "ts": "2026-12-11T14:10:00Z",
  "payload": {
    "alertId": "alt-01J...",
    "severity": "warning",
    "source": "monitor",
    "code": "device_connected",
    "title": "Dispositivo externo conectado",
    "detail": "USB Mass Storage: SanDisk",
    "occurredAt": "2026-12-11T14:09:58Z",
    "evidence": { "monitorSessionId": "3f9a1c07b2de" }
  }
}
```

### A.5 `screen.frame.meta` + binário

```json
{
  "v": 1,
  "id": "msg-030",
  "type": "screen.frame.meta",
  "ts": "2026-12-11T14:12:00.500Z",
  "payload": {
    "streamId": "str-01J...",
    "seq": 42,
    "width": 1280,
    "height": 720,
    "format": "jpeg",
    "bytes": 48213
  }
}
```

O frame binário seguinte pertence a `streamId`/`seq`; o servidor responde `screen.frame.ack`.

### A.6 `file.offer`

```json
{
  "v": 1,
  "id": "msg-040",
  "type": "file.offer",
  "ts": "2026-12-11T14:15:00Z",
  "payload": {
    "transferId": "tx-01J...",
    "direction": "server_to_client",
    "root": "inbox",
    "name": "prova-php-01.zip",
    "size": 104857600,
    "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "chunkSize": 262144
  }
}
```
