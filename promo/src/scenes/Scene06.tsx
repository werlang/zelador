import type React from 'react';
import {colors, radii, weights} from '../theme/tokens';
import type {TimingScene} from '../video/timing';
import {ConsolePanel, MONO, Panel, SceneFrame} from './common';

export const Scene06: React.FC<{scene: TimingScene}> = ({scene}) => (
  <SceneFrame number={scene.number} title={scene.title}>
    <ConsolePanel
      title="monitor"
      fontSize={17}
      style={{position: 'absolute', left: 80, top: 190, width: 900, height: 540}}
      lines={[
        '[4/4] Starting monitor and VS Code...',
        {text: '{"eventType":"session_start","monitorLlm":true,"monitorDevices":true}', color: colors.onPineMuted},
        {
          text: '{"eventType":"watched_process_discovered","processName":"ollama","pid":4321}',
          color: colors.onPineMuted,
        },
        {
          text: '{"eventType":"device_connected","deviceName":"Generic Flash Disk USB Device","whitelisted":false}',
          color: colors.onPineMuted,
        },
      ]}
    />

    <Panel style={{position: 'absolute', left: 1020, top: 190, width: 820, height: 560}}>
      <div style={{fontSize: 20, fontWeight: weights.semiBold, color: colors.pine}}>Cortar internet (whitelist)</div>
      <div
        style={{
          marginTop: 18,
          border: `1px solid ${colors.line}`,
          borderRadius: radii.card,
          overflow: 'hidden',
        }}
      >
        <div style={{height: 36, background: colors.putty, borderBottom: `1px solid ${colors.line}`, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 6}}>
          <div style={{width: 8, height: 8, borderRadius: '50%', background: colors.lineStrong}} />
          <div style={{width: 8, height: 8, borderRadius: '50%', background: colors.lineStrong}} />
          <div style={{width: 8, height: 8, borderRadius: '50%', background: colors.lineStrong}} />
          <div style={{fontFamily: MONO, fontSize: 11, color: colors.muted, marginLeft: 8}}>navegador</div>
        </div>
        <div style={{padding: '34px 28px', textAlign: 'center'}}>
          <div style={{fontSize: 34, fontWeight: weights.semiBold, color: colors.pine, lineHeight: 1.15}}>
            Bloqueado pela política
          </div>
          <div style={{fontFamily: MONO, fontSize: 14, color: colors.muted, marginTop: 10}}>URLBlocklist = *</div>
        </div>
      </div>
      <div style={{marginTop: 20, fontFamily: MONO, fontSize: 12, letterSpacing: 1.6, color: colors.amber, fontWeight: weights.bold}}>
        LIMITE HONESTO
      </div>
      <div style={{marginTop: 10, fontSize: 18, lineHeight: 1.4, color: colors.ink}}>
        <div>Só o usuário do Windows logado.</div>
        <div>Só programas que obedecem ao proxy/política.</div>
        <div style={{color: colors.muted}}>
          Firefox com proxy próprio, sockets diretos, outros perfis e o celular não são bloqueados.
        </div>
      </div>
    </Panel>
  </SceneFrame>
);
