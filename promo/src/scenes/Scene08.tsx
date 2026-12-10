import type React from 'react';
import {colors, radii, weights} from '../theme/tokens';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, SceneFrame} from './common';

export const Scene08: React.FC<{scene: TimingScene}> = ({scene}) => (
  <SceneFrame number={scene.number} title={scene.title}>
    <Panel style={{position: 'absolute', left: 80, top: 190, width: 850, height: 560}}>
      <div style={{fontSize: 24, fontWeight: weights.semiBold, color: colors.pine}}>WAMP como administrador</div>
      <div
        style={{
          marginTop: 20,
          background: colors.pine,
          borderRadius: radii.card,
          padding: '16px 18px',
          fontFamily: MONO,
          fontSize: 15,
          lineHeight: 1.5,
          color: colors.onPine,
        }}
      >
        runas.exe /user:Administrador /savecred &quot;cmd /C start C:\wamp64\wampmanager.exe&quot;
      </div>
      <div style={{marginTop: 26, fontSize: 18, color: colors.ink}}>Senha do administrador</div>
      <div
        style={{
          marginTop: 8,
          height: 44,
          border: `1px solid ${colors.lineStrong}`,
          borderRadius: radii.field,
          background: colors.paper,
          display: 'flex',
          alignItems: 'center',
          padding: '0 12px',
          fontFamily: MONO,
          fontSize: 24,
          color: colors.muted,
          letterSpacing: 4,
        }}
      >
        ••••••••
      </div>
      <div style={{marginTop: 16, fontSize: 15, color: colors.muted, lineHeight: 1.4}}>
        O Windows pede a senha uma vez e a reutiliza com /savecred nas próximas sessões.
      </div>
    </Panel>

    <Panel style={{position: 'absolute', left: 980, top: 190, width: 860, height: 560}}>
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

      <div style={{marginTop: 34, fontFamily: MONO, fontSize: 17, lineHeight: 1.6, color: colors.ink}}>
        <div>Starting the MySQL/MariaDB service as Administrador...</div>
        <div style={{color: colors.muted}}>Waiting for MySQL to start (up to 60 seconds)...</div>
        <div style={{color: colors.greenDark}}>MySQL server is running.</div>
      </div>

      <div style={{marginTop: 32, display: 'flex', alignItems: 'center', gap: 12}}>
        <div style={{height: 8, flex: 1, background: colors.line, borderRadius: 4, overflow: 'hidden'}}>
          <div style={{width: '72%', height: '100%', background: colors.green}} />
        </div>
        <div style={{fontSize: 14, color: colors.muted, fontFamily: MONO}}>até 60 s</div>
      </div>
    </Panel>
  </SceneFrame>
);
