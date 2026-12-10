# Zelador Remote — ideia para uma próxima versão

> **Status:** ideia registrada para discussão. Nada disto faz parte da v0.3.0 nem está
> implementado. O Zelador atual (USB, offline, zero-install) continua sendo a base e o
> fallback/bootstrap desta ideia.

## A ideia

Um app web onde o professor se loga e atua como **master**. Em cada máquina do
laboratório roda um script/agente cliente, com uma chave vinculada ao master, em
background. O master enxerga todas as máquinas conectadas e pode **rodar remotamente
as tarefas do Zelador** nelas (preparar/encerrar sessão). O master pode ter a pasta
da prova em seu PC e distribuí-la pela comunicação com as máquinas; ao encerrar, a
máquina do aluno copia a prova de volta para o servidor e o master baixa o resultado.

## Veredito de viabilidade

**Viável como orquestração remota de tarefas allowlistadas do Zelador.**
Não viável (nem desejável) como “controle remoto genérico”: desktop remoto,
teclado/mouse ou shell arbitrário são outro produto, pesado e arriscado para o
escopo do Zelador.

## Arquitetura proposta

```text
Master (web) ──HTTPS──> Servidor/API + armazenamento ──HTTPS (polling)──> Agente na máquina do aluno
                                                                            └─> executa os .bat do Zelador localmente
```

- O agente **inicia** a conexão de saída (polling de poucos segundos ou WebSocket).
  Isso atravessa NAT/firewall de escola sem abrir porta inbound nas máquinas.
- O master não entra no PC: ele cria um *job* (`preparar`/`encerrar` com a
  configuração), o agente busca, executa com o executor local que o Zelador já tem
  (mutex `Local\Zelador.Native`, env canônico, bats) e reporta status/logs.
- Fila de jobs com **idempotência** (retry não pode rodar a preparação duas vezes),
  heartbeat/inventário e máquina de estados:
  `pendente → executando → ok/erro/cancelado`.

### Vínculo da máquina (pairing, não chave embutida)

Uma chave única embutida no script distribuído é inválida: qualquer aluno a extrai
e falsifica um cliente. O desenho correto é *pairing* na primeira vez:

- código temporário de pareamento, gerado pelo master;
- a máquina gera uma **credencial única por dispositivo** (segredo protegido com
  DPAPI na máquina; no servidor guarda-se só o hash);
- revogação por máquina na UI; jobs presos ao `device_id`, com nonce/expiração.

### Arquivos (prova nos dois sentidos)

- Master → clientes: a pasta da prova vira um pacote versionado (zip + manifesto
  com SHA-256 por arquivo); o agente baixa, verifica e extrai de forma compatível
  com a semântica atual de cópia para a pasta de trabalho.
- Clientes → master: ao encerrar, o agente compacta o resultado (projeto + log do
  monitor) e sobe em **chunks com retomada**, progresso, cancelamento e limite de
  tamanho; o master baixa um zip por máquina.
- Na LAN as máquinas podem trocar arquivos direto após o handshake; o servidor só
  sinaliza. Via internet da escola, o relé pelo servidor pode ser gargalo.
- Observação: um app web puro no navegador **não** lê a pasta local do master
  sozinho — ou ele faz upload da pasta, ou o servidor roda no PC dele e lê uma
  pasta escolhida localmente.

### Segurança (linha dura)

- Somente comandos pré-definidos com schema fechado de parâmetros. Shell arbitrário
  transformaria o vazamento de uma conta em botnet da sala inteira.
- TLS em tudo; master com MFA/roles; trilha de auditoria de quem mandou cada job.
- Um agente que faz polling + executa remoto + transfere arquivo **parece um
  RAT/C2 para antivírus** — espere falsos positivos de Defender/SmartScreen e
  trate assinatura/transparência como requisito, não enfeite.

## Conflitos com as premissas atuais do Zelador

1. **Zero-install/offline × persistência.** Agente em background que sobrevive a
   reboot exige instalação uma vez por máquina (serviço/tarefa). O USB vira o
   *bootstrap*: instala/pareia na primeira visita; depois persiste. Rodando só na
   sessão do usuário, o agente morre no logout e pode ser encerrado pelo aluno —
   aí o “controle” é só detecção (ficou offline no mapa), nunca imposição.
2. **Nuvem × laboratório offline.** Se a sala não tem internet, master em nuvem é
   inalcançável. Para prova, servidor **local no PC do professor** (LAN-first, login
   local) encaixa melhor; nuvem/multi-sala é fase posterior, com sync.
3. **Whitelist × agente.** Com o corte de internet da v0.3.0 ligado, o host do
   servidor precisa ser `DIRECT` no PAC (o agente entra na whitelist por desenho).
4. **Privacidade/LGPD.** Centralizar entregas e logs de alunos exige retenção
   curta, exclusão e controle de acesso; servidor local minimiza a superfície.
5. **Integração natural:** o agente pode reusar bump/launch plan atuais
   (`Get-SessionLaunchPlan`, `Get-SessionChildEnvironment`) como outro “launcher”
   dos mesmos bats, sem tocar na lógica dos workflows.

## Não-objetivos

- Remote desktop (tela/teclado/mouse) e shell livre.
- Chave de API única embutida no script distribuído.
- Instalação silenciosa sem a TI.
- Prometer bloqueio/controle total sem admin: sem serviço privilegiado, o aluno
  pode matar o agente, desligar a máquina ou usar o celular — o master detecta,
  não impede.

## Fases sugeridas

- **Fase 0 — hoje:** USB offline atual; também serve de bootstrap/pairing.
- **Fase 1 — MVP LAN-first:** servidor leve no PC do professor (UI web local +
  API + armazenamento em disco), agente PowerShell 5.1 puro iniciado pelo
  Zelador/USB, pairing por máquina, heartbeat/inventário, jobs allowlistados de
  preparar/encerrar com a configuração do master, logs/status.
- **Fase 2:** transferência de arquivos robusta (retomada, hash, progresso),
  grupos sala/turma, auto-update assinado do agente.
- **Fase 3 (só com demanda):** conta em nuvem e sync multi-sala.

## Perguntas abertas

- Stack do servidor e onde ele roda por padrão (PC do professor? VM da escola?
  nuvem?) — e quem faz backup dele?
- Agente como serviço (exige TI/admin uma vez) ou só na sessão do usuário?
- Modelo de contas: login local no servidor vs. conta nuvem com MFA.
- Retenção/exclusão automática dos arquivos e logs dos alunos.
- Como agrupar máquinas (sala, turma, patrimônio) e nomear clientes sem depender
  do nome do computador.
