import type React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {ConfirmationDialog} from '../components/ConfirmationDialog';
import {colors, weights} from '../theme/tokens';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, SceneFrame, Timeline} from './common';

export const Scene05: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const at = (index: number) => Math.max(0.5, scene.sentences[index].start - scene.start);

  const steps = [
    {time: at(2), title: '[1/4] Running cleanup...', detail: 'cleanup_wamp.bat'},
    {
      time: at(2) + 1.2,
      title: 'Dropping databases of projects in C:\\wamp64\\www...',
      detail: 'Syncing VS Code extensions...',
    },
    {time: at(3), title: '[2/4] Starting WAMP...', detail: 'Waiting for MySQL to start (up to 60 seconds)...'},
    {
      time: at(4),
      title: '[3/4] Preparing the project from the flash drive...',
      detail: 'macOS metadata, database import and project copy',
    },
    {
      time: at(5),
      title: '[4/4] Starting monitor and VS Code...',
      detail: 'Internet whitelist applied (só se Cortar internet estiver ligado)',
    },
    {
      time: at(5) + 1.4,
      title: 'code "%PROJECT_DEST%"',
      detail: 'VS Code abre na pasta da prova',
    },
    {time: at(6), title: 'Setup completed successfully!', detail: ''},
  ];

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 132,
          width: 560,
          height: 600,
          transform: 'scale(1.35)',
          transformOrigin: 'top left',
        }}
      >
        <ConfirmationDialog
          mode="setup"
          cleanup
          items={[
            {
              severity: 'warning',
              text: 'A limpeza apaga SOMENTE as pastas listadas em cleanup-folders.txt (incluindo WAMP, pastas públicas e perfil do usuário, se estiverem no arquivo), remove os bancos dos projetos em C:\\wamp64\\www e esvazia a lixeira.',
            },
            {severity: 'info', text: 'O WAMP será iniciado e o console aguarda o MySQL.'},
            {severity: 'info', text: 'O único .sql encontrado será importado.'},
            {
              severity: 'warning',
              text: 'As extensões do VS Code serão sincronizadas com extensions.txt: as que não estão na lista serão desinstaladas e as que faltam serão instaladas.',
            },
            {
              severity: 'info',
              text: 'Apenas a pasta de origem da prova escolhida será copiada para C:\\wamp64\\www.',
            },
          ]}
        />
      </div>

      <Panel style={{position: 'absolute', left: 900, top: 132, width: 940, height: 700}}>
        <div style={{fontSize: 26, fontWeight: weights.semiBold, color: colors.pine}}>Preparar sessão</div>
        <div style={{fontFamily: MONO, fontSize: 14, color: colors.muted, marginTop: 4}}>etapas reais do setup_session.bat</div>
        <Timeline steps={steps} style={{marginTop: 26}} titleSize={18} detailSize={14} />
      </Panel>

      <div
        style={{
          position: 'absolute',
          left: 900,
          top: 840,
          width: 940,
          height: 2,
          background: colors.line,
          opacity: frame > 2 * fps ? 1 : 0,
        }}
      />
    </SceneFrame>
  );
};
