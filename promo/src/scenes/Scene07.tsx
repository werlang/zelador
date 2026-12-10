import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, consoleColors, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {ConsolePanel, MONO, Panel, SceneFrame, Timeline} from './common';

export const Scene07: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const whitelistAt = anchorTime(7, 'timeline-whitelist');
  const copyAt = anchorTime(7, 'timeline-copy');
  const monitorAt = anchorTime(7, 'timeline-monitor');
  const cleanupAt = anchorTime(7, 'timeline-cleanup');
  const folderOpacity = interpolate(frame, [(copyAt - 0.4) * fps, copyAt * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const steps = [
    {
      time: whitelistAt,
      title: 'Internet whitelist removed; previous per-user settings restored.',
      detail: 'remove o bloqueio de internet (finish_session.bat:46-52)',
    },
    {
      time: copyAt,
      title: 'Using numbered destination: "E:\\resultados\\prova-php-012"',
      detail: 'cópia de volta com pasta numerada (finish_session.bat:141-169)',
    },
    {
      time: monitorAt,
      title: 'LlmMonitor_20261210T130501Z_3f9a1c07b2de.jsonl',
      detail: 'Monitor.ps1 -Shutdown exporta o log (:173-197)',
    },
    {
      time: cleanupAt,
      title: 'Cleanup completed successfully!',
      detail: 'limpeza final (finish_session.bat:199-229)',
    },
  ];

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <Panel style={{position: 'absolute', left: 80, top: 180, width: 900, height: 460}}>
        <div style={{fontSize: 28, fontWeight: weights.semiBold, color: colors.pine}}>Encerrar sessão</div>
        <div style={{fontFamily: MONO, fontSize: 14, color: colors.muted, marginTop: 4}}>
          etapas reais do finish_session.bat
        </div>
        <Timeline steps={steps} style={{marginTop: 30}} titleSize={19} detailSize={14} />
      </Panel>

      <ConsolePanel
        style={{position: 'absolute', left: 1020, top: 190, width: 820, height: 260}}
        fontSize={16}
        lineTimes={[whitelistAt, copyAt, copyAt + 1, copyAt + 2.5, cleanupAt + 3]}
        lines={[
          {text: 'Internet whitelist removed; previous per-user settings restored.', color: consoleColors.muted},
          {
            text: 'WARNING: "E:\\resultados\\prova-php-01" already exists. Copying to a numbered folder instead of merging.',
            color: colors.amber,
          },
          'Using numbered destination: "E:\\resultados\\prova-php-012"',
          'Copy completed.',
          'Session finished.',
        ]}
      />

      <Panel style={{position: 'absolute', left: 1020, top: 540, width: 820, height: 260, opacity: folderOpacity}}>
        <div style={{fontSize: 22, fontWeight: weights.semiBold, color: colors.pine}}>Pendrive</div>
        <div style={{fontFamily: MONO, fontSize: 18, lineHeight: 1.6, marginTop: 16, color: colors.ink, whiteSpace: 'pre'}}>
          <div style={{fontWeight: weights.bold, color: colors.pine}}>E:\resultados\</div>
          <div>├── prova-php-01\</div>
          <div style={{color: colors.greenDark, fontWeight: weights.bold}}>└── prova-php-012\</div>
          <div style={{paddingLeft: 28, color: colors.muted}}>
            └── LlmMonitor_20261210T130501Z_3f9a1c07b2de.jsonl
          </div>
        </div>
        <div style={{marginTop: 18, fontSize: 13, fontFamily: MONO, color: colors.greenDark}}>
          robocopy /E /COPY:DAT /R:2 /W:1 /NP
        </div>
      </Panel>
    </SceneFrame>
  );
};
