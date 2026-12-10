import type React from 'react';
import {Img, staticFile} from 'remotion';
import {colors, radii, space, typography, weights} from '../../theme/tokens';
import {DependentCard, DetailRow, FieldDetail, SettingCard} from './cards';
import {
  DEFAULT_FIELDS,
  DEFAULT_SWITCHES,
  type ZeladorBanner,
  type ZeladorCardId,
  type ZeladorFields,
  type ZeladorMode,
  type ZeladorSwitches,
} from './model';
import {Field, LinkButton, PrimaryButton, QuietButton, Scrollbar} from './primitives';

export type ZeladorWindowProps = {
  mode?: ZeladorMode;
  switches?: Partial<ZeladorSwitches>;
  fields?: Partial<ZeladorFields>;
  scroll?: number;
  banner?: ZeladorBanner | null;
  highlight?: ZeladorCardId | null;
  projectPath?: string;
  version?: string;
  impactSummary?: string;
  impactLead?: string;
  saveStatus?: string;
  impactCount?: number;
  commandHint?: string;
};

const ModeCard: React.FC<{
  title: string;
  hint: string;
  selected: boolean;
}> = ({title, hint, selected}) => (
  <div
    style={{
      background: selected ? colors.greenTint : colors.paper,
      border: `1px solid ${selected ? colors.pine : colors.line}`,
      borderRadius: radii.control,
      padding: '8px 10px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 9,
    }}
  >
    <div
      style={{
        width: 15,
        height: 15,
        marginTop: 2,
        borderRadius: '50%',
        border: `1.5px solid ${selected ? colors.green : colors.lineStrong}`,
        background: colors.paper,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
      }}
    >
      {selected ? <div style={{width: 7, height: 7, borderRadius: '50%', background: colors.green}} /> : null}
    </div>
    <div>
      <div style={{fontSize: 14, fontWeight: weights.semiBold, lineHeight: 1.2}}>{title}</div>
      <div style={{fontSize: 11, color: colors.muted, marginTop: 1, lineHeight: 1.3}}>{hint}</div>
    </div>
  </div>
);

const Banner: React.FC<{banner: ZeladorBanner}> = ({banner}) => {
  const palette =
    banner.kind === 'error'
      ? {background: colors.dangerBg, border: colors.danger, title: colors.danger}
      : banner.kind === 'warning'
        ? {background: colors.amberBg, border: colors.amber, title: colors.amber}
        : {background: colors.greenTint, border: colors.green, title: colors.greenDark};

  return (
    <div
      style={{
        marginTop: 10,
        padding: '8px 10px',
        border: `1px solid ${palette.border}`,
        background: palette.background,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <div style={{minWidth: 0}}>
        <div style={{fontSize: 12, fontWeight: weights.semiBold, color: palette.title}}>{banner.title}</div>
        <div style={{fontSize: 11, marginTop: 2, lineHeight: 1.35, whiteSpace: 'pre-line'}}>{banner.text}</div>
      </div>
      <div style={{display: 'flex', gap: 6, flexShrink: 0}}>
        {banner.showRetry ? <QuietButton>Tentar salvar</QuietButton> : null}
        {banner.showReload ? <QuietButton>Recarregar</QuietButton> : null}
      </div>
    </div>
  );
};

const ImpactCard: React.FC<{summary: string; lead: string; saveStatus: string; count: number}> = ({
  summary,
  lead,
  saveStatus,
  count,
}) => (
  <div
    style={{
      marginTop: 12,
      padding: '10px 12px',
      background: colors.putty,
      border: `1px solid ${colors.line}`,
      boxSizing: 'border-box',
    }}
  >
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <div style={{fontSize: 14, fontWeight: weights.semiBold}}>Impacto desta sessão</div>
      <div style={{fontSize: 10, color: colors.muted, marginLeft: 12}}>{saveStatus}</div>
    </div>
    {summary ? <div style={{fontSize: 11, color: colors.muted, marginTop: 2}}>{summary}</div> : null}
    {lead ? (
      <div style={{display: 'grid', gridTemplateColumns: '13px minmax(0, 1fr)', marginTop: 7}}>
        <div style={{width: 5, height: 5, background: colors.amber, marginTop: 6}} />
        <div style={{fontSize: 12, lineHeight: 1.3}}>{lead}</div>
      </div>
    ) : null}
    <div style={{marginTop: 4}}>
      <LinkButton>Ver todos os efeitos{count > 0 ? ` (${count})` : ''}</LinkButton>
    </div>
  </div>
);

const WindowControl: React.FC<{kind: 'minimize' | 'maximize' | 'close'}> = ({kind}) => (
  <div
    style={{
      width: 46,
      height: 32,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    {kind === 'minimize' ? <div style={{width: 10, height: 1, background: colors.onPineMuted}} /> : null}
    {kind === 'maximize' ? (
      <div style={{width: 9, height: 9, border: `1px solid ${colors.onPineMuted}`}} />
    ) : null}
    {kind === 'close' ? (
      <div style={{position: 'relative', width: 10, height: 10}}>
        <div
          style={{
            position: 'absolute',
            top: 4.5,
            left: -1,
            width: 12,
            height: 1,
            background: colors.onPineMuted,
            rotate: '45deg',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 4.5,
            left: -1,
            width: 12,
            height: 1,
            background: colors.onPineMuted,
            rotate: '-45deg',
          }}
        />
      </div>
    ) : null}
  </div>
);

// A barra de título do Windows mostra o ícone da janela (native/SessionApp.ps1:877-880),
// o título da janela (native/App.xaml:4) e os controles padrão; sem marca da Microsoft.
const TitleBar: React.FC = () => (
  <div
    style={{
      height: 32,
      background: colors.pine,
      borderBottom: `1px solid ${colors.pineSoft}`,
      display: 'flex',
      alignItems: 'center',
      paddingLeft: 12,
      gap: 8,
      boxSizing: 'border-box',
      flexShrink: 0,
    }}
  >
    <Img src={staticFile('zelador.png')} style={{width: 16, height: 16}} />
    <div style={{fontSize: 12, color: colors.onPine, lineHeight: 1}}>Zelador</div>
    <div style={{marginLeft: 'auto', display: 'flex', height: '100%'}}>
      <WindowControl kind="minimize" />
      <WindowControl kind="maximize" />
      <WindowControl kind="close" />
    </div>
  </div>
);

const Header: React.FC<{projectPath: string; version: string}> = ({projectPath, version}) => (
  <div
    style={{
      background: colors.pine,
      borderBottom: `3px solid ${colors.green}`,
      padding: '13px 22px 11px',
      boxSizing: 'border-box',
      flexShrink: 0,
    }}
  >
    <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16}}>
      <div>
        <div style={{display: 'flex', alignItems: 'flex-end'}}>
          <div style={{fontSize: typography.headerTitle, fontWeight: weights.semiBold, color: colors.onPine, lineHeight: 1.1}}>
            Zelador
          </div>
          {/* VersionText: native/SessionApp.ps1:879, valor de config/settings.example.json:2 */}
          <div style={{fontSize: 11, color: colors.onPineMuted, marginLeft: 8, marginBottom: 4, lineHeight: 1}}>
            {version}
          </div>
        </div>
        <div style={{fontSize: typography.headerSubtitle, color: colors.onPineMuted, marginTop: 2, lineHeight: 1.25}}>
          Preparação e encerramento de sessões de prova
        </div>
      </div>
      {/* ProjectPathText = AppRoot: native/SessionApp.ps1:336 */}
      <div
        style={{
          fontSize: 10,
          color: colors.onPineMuted,
          maxWidth: 330,
          marginBottom: 4,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {projectPath}
      </div>
    </div>
  </div>
);

const Footer: React.FC<{mode: ZeladorMode; commandHint: string}> = ({mode, commandHint}) => (
  <div
    style={{
      background: colors.pine,
      padding: `${space.footerY}px 22px`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 14,
      boxSizing: 'border-box',
      flexShrink: 0,
    }}
  >
    <div style={{minWidth: 0}}>
      <div style={{fontSize: typography.status, fontWeight: weights.semiBold, color: colors.onPine, lineHeight: 1.25}}>
        Pronto para começar.
      </div>
      {/* CommandHint: native/SessionApp.ps1:264 */}
      <div style={{fontSize: typography.statusHint, color: colors.onPineMuted, marginTop: 1, lineHeight: 1.25, whiteSpace: 'normal'}}>
        {commandHint}
      </div>
    </div>
    <div style={{flexShrink: 0}}>
      <PrimaryButton>{mode === 'setup' ? 'Preparar sessão' : 'Encerrar sessão'}</PrimaryButton>
    </div>
  </div>
);

export const ZeladorWindow: React.FC<ZeladorWindowProps> = ({
  mode = 'setup',
  switches,
  fields,
  scroll = 0,
  banner = null,
  highlight = null,
  projectPath = 'E:\\Zelador',
  version = 'v0.3.3',
  // SessionApp.ps1:242 para os defaults (cleanup + copyProject).
  impactSummary = 'A preparação inclui limpeza e cópia para a pasta do aluno.',
  // SessionApp.ps1:215 + SessionApp.Core.ps1:490 para os defaults, workFolder C:\wamp64\www.
  impactLead = 'A limpeza apaga SOMENTE as pastas listadas em cleanup-folders.txt (incluindo WAMP, pastas públicas e perfil do usuário, se estiverem no arquivo), remove os bancos dos projetos em C:\\wamp64\\www e esvazia a lixeira.',
  // SessionApp.ps1:353.
  saveStatus = 'Configuração carregada',
  // Get-SessionImpact para os defaults de setup: 11 itens (SessionApp.Core.ps1:476-535).
  impactCount = 11,
  // SessionApp.ps1:264.
  commandHint = 'A execução abre um console separado e informa apenas o código de saída observado.',
}) => {
  const s: ZeladorSwitches = {...DEFAULT_SWITCHES, ...switches};
  const f: ZeladorFields = {...DEFAULT_FIELDS, ...fields};
  const card = (id: ZeladorCardId) => highlight === id;

  const workFolderEnabled = s.cleanup || s.copyProject || s.copyProjectBack;
  const sourceFolderEnabled = s.removeMacosJunk || s.importDb || s.copyProject || s.copyProjectBack;

  return (
    <div
      style={{
        width: 920,
        height: 712,
        background: colors.putty,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: typography.family,
        fontSize: typography.windowBase,
        color: colors.ink,
        lineHeight: 1.35,
        boxSizing: 'border-box',
      }}
    >
      <TitleBar />
      <Header projectPath={projectPath} version={version} />

      <div style={{flex: 1, position: 'relative', overflow: 'hidden'}}>
        <div style={{padding: '14px 34px 22px 22px', transform: `translateY(${-scroll}px)`}}>
          <div style={{fontSize: typography.sectionTitle, fontWeight: weights.semiBold, lineHeight: 1.2}}>
            O que você vai fazer
          </div>

          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 7}}>
            <ModeCard title="Preparar sessão" hint="Limpar, copiar e abrir." selected={mode === 'setup'} />
            <ModeCard title="Encerrar sessão" hint="Salvar e limpar." selected={mode === 'finish'} />
          </div>

          {banner ? <Banner banner={banner} /> : null}

          <ImpactCard summary={impactSummary} lead={impactLead} saveStatus={saveStatus} count={impactCount} />

          <div style={{marginTop: 15}}>
            <div style={{fontSize: typography.sectionTitle, fontWeight: weights.semiBold, lineHeight: 1.2}}>
              Configuração
            </div>
            <div style={{fontSize: typography.cardHint, color: colors.muted, marginTop: 1, lineHeight: 1.35}}>
              Salvo automaticamente. Opções desligadas deixam os campos e arquivos relacionados desativados.
            </div>
          </div>

          <div style={{marginTop: 2}}>
            <div style={{fontSize: typography.groupHeader, fontWeight: weights.bold, color: colors.muted, margin: '16px 2px 7px'}}>
              MÁQUINA E LIMPEZA
            </div>

            <SettingCard
              title="Limpar o computador"
              hint="Apaga somente as pastas listadas em cleanup-folders.txt (WAMP, pastas públicas, perfil e usuário atual), remove bancos da pasta de trabalho e esvazia a lixeira."
              checked={s.cleanup}
              highlight={card('cleanup')}
            >
              <DetailRow
                label="Pastas que serão limpas"
                hint="Uma entrada por linha em cleanup-folders.txt. Pastas fora da lista não são apagadas."
                action="Abrir cleanup-folders.txt"
                enabled={s.cleanup}
              />
            </SettingCard>

            <SettingCard
              title="Sincronizar extensões do VS Code"
              hint="Instala as extensões de extensions.txt e desinstala todas as outras. Funciona mesmo com a limpeza desligada."
              checked={s.syncExtensions}
              highlight={card('extensions')}
            >
              <DetailRow
                label="Extensões permitidas"
                hint="Um identificador por linha, no arquivo extensions.txt."
                action="Abrir extensions.txt"
                enabled={s.syncExtensions}
              />
            </SettingCard>

            <SettingCard
              title="Cortar internet (whitelist)"
              hint="Para o usuário do Windows logado, sem pedir admin: navegadores e outros programas que obedecem às configurações de proxy/política passam a acessar só o localhost (WAMP) e os hosts do allowed-hosts.txt. Programas que ignoram proxy e o celular do aluno não são bloqueados."
              checked={s.blockInternet}
              highlight={card('internet')}
            >
              <DetailRow
                label="Hosts permitidos"
                hint="Um host ou URL por linha em allowed-hosts.txt. Vazio: só o localhost."
                action="Abrir allowed-hosts.txt"
                enabled={s.blockInternet}
              />
            </SettingCard>

            <SettingCard
              title="Iniciar o WAMP"
              hint="Sem o MySQL ligado, os bancos não são importados nem removidos."
              checked={s.startWamp}
              highlight={card('wamp')}
            />

            <DependentCard
              title="Pasta de trabalho do aluno"
              hint="Pasta no computador onde o aluno fará a prova (ex.: C:\wamp64\www ou C:\provas). Ativa ao copiar, recolher ou limpar bancos."
              enabled={workFolderEnabled}
              highlight={card('workFolder')}
            >
              <Field value={f.workFolder} placeholder="Padrão: C:\wamp64\www" disabled={!workFolderEnabled} />
            </DependentCard>

            <div style={{fontSize: typography.groupHeader, fontWeight: weights.bold, color: colors.muted, margin: '16px 2px 7px'}}>
              PROVA
            </div>

            <DependentCard
              title="Pasta de origem da prova"
              hint="Origem dos arquivos da prova, em caminho relativo à raiz do Zelador (ex.: public). Ativa se alguma opção da prova estiver ligada."
              enabled={sourceFolderEnabled}
              highlight={card('sourceFolder')}
            >
              <Field
                value={f.sourceFolder}
                placeholder="Relativo à raiz do pendrive (vazio: pergunta)"
                disabled={!sourceFolderEnabled}
              />
            </DependentCard>

            <SettingCard
              title="Remover metadados do macOS"
              hint="Apaga da pasta da prova os arquivos .DS_Store e ._* (AppleDouble) e as pastas .Spotlight-V100, .Trashes, .fseventsd e similares."
              checked={s.removeMacosJunk}
              highlight={card('macos')}
            />

            <SettingCard
              title="Importar o banco da prova"
              hint="Importa o arquivo .sql da pasta da prova no MySQL."
              checked={s.importDb}
              highlight={card('importDb')}
            >
              <FieldDetail label="Arquivo .sql" hint="Nome ou caminho dentro da pasta da prova." enabled={s.importDb}>
                <Field value={f.dbFile} placeholder="Vazio: usa o único .sql" disabled={!s.importDb} />
              </FieldDetail>
            </SettingCard>

            <SettingCard
              title="Copiar a prova para a pasta do aluno"
              hint="Copia apenas a pasta de origem escolhida para a pasta de trabalho do aluno."
              checked={s.copyProject}
              highlight={card('copyProject')}
            />

            <SettingCard
              title="Abrir o projeto no VS Code"
              hint="Só abre quando a cópia para a pasta do aluno está ligada."
              checked={s.openInVscode}
              highlight={card('vscode')}
            />

            <div style={{fontSize: typography.groupHeader, fontWeight: weights.bold, color: colors.muted, margin: '16px 2px 7px'}}>
              MONITORAMENTO
            </div>

            <SettingCard
              title="Monitorar processos"
              hint="Registra no log quando os programas da lista abrem e fecham: IAs locais, mensageiros, VPNs ou qualquer outro."
              checked={s.monitorProcesses}
              highlight={card('monitorProcesses')}
            >
              <DetailRow
                label="Processos monitorados"
                hint="Um nome de processo por linha, no arquivo monitored-processes.txt."
                action="Abrir monitored-processes.txt"
                enabled={s.monitorProcesses}
              />
            </SettingCard>

            <SettingCard
              title="Encerrar processos monitorados durante a sessão"
              hint="Se um programa da lista for aberto durante a prova, o monitor fecha o processo automaticamente e registra a tentativa no relatório JSON."
              checked={s.killMonitoredProcesses}
              disabled={!s.monitorProcesses}
              highlight={card('killProcesses')}
            />

            <SettingCard
              title="Registrar dispositivos externos"
              hint="Anota no log quando um pendrive, HD ou outro dispositivo é conectado durante a sessão. O pendrive da prova é ignorado."
              checked={s.monitorExternalDrive}
              highlight={card('monitorDrive')}
            />

            <div style={{fontSize: typography.groupHeader, fontWeight: weights.bold, color: colors.muted, margin: '16px 2px 7px'}}>
              ENCERRAMENTO
            </div>

            <SettingCard
              title="Copiar o projeto de volta"
              hint="Salva um projeto da pasta de trabalho do aluno no pendrive antes da limpeza."
              checked={s.copyProjectBack}
              highlight={card('copyBack')}
            >
              <FieldDetail label="Pasta de resultados" hint="Pasta na raiz do pendrive." enabled={s.copyProjectBack}>
                <Field
                  value={f.destinationFolder}
                  placeholder="Vazio: o console pergunta"
                  disabled={!s.copyProjectBack}
                />
              </FieldDetail>
            </SettingCard>
          </div>
        </div>
        <Scrollbar scroll={scroll} />
      </div>

      <Footer mode={mode} commandHint={commandHint} />
    </div>
  );
};
