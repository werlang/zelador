import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowsTitleBar} from '../components/WindowsTitleBar';
import {colors, consoleColors, radii, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {ConsolePanel, MONO, Panel, SceneFrame} from './common';

export const Scene06: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const consoleAt = anchorTime(5, 'console-monitor');
  const reportAt = anchorTime(5, 'report');
  const policyAt = anchorTime(5, 'policy-card');
  const limitsAt = anchorTime(5, 'limits');
  const reveal = (at: number) =>
    interpolate(frame, [(at - 0.4) * fps, at * fps], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <ConsolePanel
        style={{position: 'absolute', left: 80, top: 300, width: 900, height: 300}}
        fontSize={19}
        lineTimes={[consoleAt, consoleAt, consoleAt, reportAt]}
        lines={[
          '[4/4] Starting monitor and VS Code...',
          {text: '{"eventType":"session_start","monitorLlm":true,"monitorDevices":true}', color: consoleColors.muted},
          {
            text: '{"eventType":"watched_process_discovered","processName":"ollama","pid":4321}',
            color: consoleColors.muted,
          },
          {
            text: '{"eventType":"device_connected","deviceName":"Generic Flash Disk USB Device","whitelisted":false}',
            color: consoleColors.muted,
          },
        ]}
      />

      <Panel style={{position: 'absolute', left: 1020, top: 280, width: 820, height: 400, opacity: reveal(policyAt)}}>
        <div style={{fontSize: 21, fontWeight: weights.semiBold, color: colors.pine}}>Cortar internet (whitelist)</div>
        <div style={{marginTop: 16, border: `1px solid ${colors.line}`, borderRadius: radii.card, overflow: 'hidden'}}>
          <WindowsTitleBar title="navegador" variant="light" height={30} />
          <div style={{padding: '28px 22px', textAlign: 'center'}}>
            <div style={{fontSize: 34, fontWeight: weights.semiBold, color: colors.pine, lineHeight: 1.15}}>
              Bloqueado pela política
            </div>
            <div style={{fontFamily: MONO, fontSize: 14, color: colors.muted, marginTop: 10}}>URLBlocklist = *</div>
          </div>
        </div>
        <div style={{marginTop: 20, opacity: 0.55 + 0.45 * reveal(limitsAt)}}>
          <div style={{fontFamily: MONO, fontSize: 12, letterSpacing: 1.6, color: colors.amber, fontWeight: weights.bold}}>
            LIMITE HONESTO
          </div>
          <div style={{marginTop: 8, fontSize: 19, lineHeight: 1.4, color: colors.ink}}>
            <div>Só o usuário do Windows logado.</div>
            <div>Só programas que obedecem ao proxy/política.</div>
            <div style={{color: colors.muted}}>
              Firefox com proxy próprio, sockets diretos, outros perfis e o celular não são bloqueados.
            </div>
          </div>
        </div>
      </Panel>
    </SceneFrame>
  );
};
