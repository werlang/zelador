import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, consoleColors, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {ConsolePanel, MONO, Panel, SceneFrame} from './common';

export const Scene08: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const launchAt = anchorTime(8, 'console-launch');
  const passwordAt = anchorTime(8, 'password-prompt');
  const alreadyOpenAt = anchorTime(8, 'wamp-open-branch');
  const runningAt = anchorTime(8, 'mysql-running');

  const branchOpacity = interpolate(frame, [(alreadyOpenAt - 0.4) * fps, alreadyOpenAt * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const runningOpacity = 1;

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <ConsolePanel
        style={{position: 'absolute', left: 80, top: 240, width: 1000, height: 260}}
        fontSize={18}
        lineTimes={[launchAt, launchAt + 0.5, passwordAt, passwordAt + 0.5, runningAt, runningAt + 1]}
        lines={[
          'runas.exe /user:Administrador /savecred "cmd /C start C:\\wamp64\\wampmanager.exe"',
          '- Launching "C:\\wamp64\\wampmanager.exe" as Administrador...',
          // Texto do prompt do Windows pt-BR, não do repositório.
          'Digite a senha para Administrador:',
          '********',
          'Waiting for MySQL to start (up to 60 seconds)...',
          {text: 'MySQL server is running.', color: consoleColors.text},
        ]}
      />

      <Panel
        style={{
          position: 'absolute',
          left: 80,
          top: 620,
          width: 1000,
          height: 90,
          opacity: branchOpacity,
          padding: '14px 18px',
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 12, color: colors.amber, fontWeight: weights.bold}}>
          SE O WAMP JÁ ESTIVER ABERTO
        </div>
        <div style={{fontFamily: MONO, fontSize: 14, color: colors.muted, marginTop: 4}}>
          Starting the MySQL/MariaDB service as Administrador...
        </div>
      </Panel>

      <Panel style={{position: 'absolute', left: 1100, top: 320, width: 740, height: 220, opacity: runningOpacity}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: '50%',
              background: colors.green,
              border: `6px solid ${colors.greenTint}`,
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{fontSize: 30, fontWeight: weights.semiBold, color: colors.pine, lineHeight: 1.2}}>
              MySQL server is running.
            </div>
            <div style={{fontFamily: MONO, fontSize: 14, color: colors.muted, marginTop: 4}}>wampmysqld64</div>
          </div>
        </div>
        <div style={{marginTop: 28, fontFamily: MONO, fontSize: 15, color: colors.muted, lineHeight: 1.5}}>
          O console aguarda o MySQL responder; o padrão do script é até 60 segundos.
        </div>
      </Panel>
    </SceneFrame>
  );
};
