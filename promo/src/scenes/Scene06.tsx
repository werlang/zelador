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

      <Panel style={{position: 'absolute', left: 1020, top: 250, width: 820, height: 470, opacity: reveal(policyAt)}}>
        <div style={{fontSize: 21, fontWeight: weights.semiBold, color: colors.pine}}>Com o corte ligado</div>
        <div style={{marginTop: 16, border: `1px solid ${colors.line}`, borderRadius: radii.card, overflow: 'hidden'}}>
          <WindowsTitleBar title="navegador" variant="light" height={30} />
          <div style={{fontFamily: MONO, fontSize: 15, color: colors.muted, padding: '10px 18px', borderBottom: `1px solid ${colors.line}`}}>
            www.google.com
          </div>
          <div style={{padding: '30px 22px 32px', textAlign: 'center'}}>
            <div style={{fontSize: 34, fontWeight: weights.semiBold, color: colors.ink, lineHeight: 1.15}}>
              Não há conexão com a Internet
            </div>
            <div style={{fontSize: 17, color: colors.muted, marginTop: 10}}>O site simplesmente não carrega.</div>
          </div>
        </div>
        <div style={{marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10}}>
          {[
            {host: 'localhost', note: 'WAMP', ok: true},
            {host: 'www.php.net', note: 'na sua lista', ok: true},
            {host: 'chatgpt.com', note: 'fora da lista', ok: false},
          ].map((row, index) => (
            <div
              key={row.host}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                fontSize: 20,
                opacity: interpolate(frame, [(policyAt + 1 + index * 0.5) * fps, (policyAt + 1.4 + index * 0.5) * fps], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: row.ok ? colors.green : colors.danger,
                  color: colors.onPine,
                  fontSize: 16,
                  fontWeight: weights.bold,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {row.ok ? '✓' : '×'}
              </div>
              <div style={{fontFamily: MONO, color: colors.ink, width: 260}}>{row.host}</div>
              <div style={{color: colors.muted}}>{row.ok ? `abre · ${row.note}` : `sem internet · ${row.note}`}</div>
            </div>
          ))}
        </div>
        <div style={{marginTop: 22, fontSize: 18, color: colors.muted, opacity: reveal(limitsAt)}}>
          Vale para o usuário do Windows logado.
        </div>
      </Panel>
    </SceneFrame>
  );
};
