import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, consoleColors, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {ConsolePanel, MONO, Panel, SceneFrame} from './common';

export const Scene08: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const launchAt = anchorTime(7, 'console-launch');
  const passwordAt = anchorTime(7, 'password-prompt');
  const runningAt = anchorTime(7, 'mysql-running');

  const runningOpacity = 1;

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <Panel
        style={{
          position: 'absolute',
          left: 80,
          top: 160,
          width: 1000,
          height: 64,
          padding: '10px 16px',
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 11, color: colors.amber, fontWeight: weights.bold}}>
          comando executado pelo script (bin/start_wamp.bat:126)
        </div>
        <div style={{fontFamily: MONO, fontSize: 14, color: colors.ink, marginTop: 4}}>
          runas.exe /user:Administrador /savecred &quot;cmd /C start C:\wamp64\wampmanager.exe&quot;
        </div>
      </Panel>

      <ConsolePanel
        style={{position: 'absolute', left: 80, top: 250, width: 1000, height: 260}}
        fontSize={18}
        lineTimes={[launchAt, passwordAt, passwordAt + 0.5, runningAt]}
        lines={[
          '- Launching "C:\\wamp64\\wampmanager.exe" as Administrador...',
          // Texto do prompt do Windows pt-BR, não do repositório; o cursor fica,
          // mas o runas não ecoa caracteres da senha.
          'Digite a senha para Administrador: ▌',
          'Waiting for MySQL to start (up to 60 seconds)...',
          {text: 'MySQL server is running.', color: consoleColors.text},
        ]}
      />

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
