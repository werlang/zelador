import type React from 'react';
import {colors, weights} from '../theme/tokens';
import type {TimingScene} from '../video/timing';
import {ConsolePanel, MONO, Panel, SceneFrame} from './common';

export const Scene07: React.FC<{scene: TimingScene}> = ({scene}) => (
  <SceneFrame number={scene.number} title={scene.title}>
    <ConsolePanel
      title="finish_session"
      fontSize={16}
      style={{position: 'absolute', left: 80, top: 190, width: 1040, height: 540}}
      lines={[
        {text: 'Internet whitelist removed; previous per-user settings restored.', color: colors.onPineMuted},
        {
          text: 'WARNING: "E:\\resultados\\prova-php-01" already exists. Copying to a numbered folder instead of merging.',
          color: colors.amber,
        },
        'Using numbered destination: "E:\\resultados\\prova-php-012"',
        'Copying "C:\\wamp64\\www\\prova-php-01" to "E:\\resultados\\prova-php-012"...',
        'Copy completed.',
        'Cleanup completed successfully!',
        'Session finished.',
      ]}
    />

    <Panel style={{position: 'absolute', left: 1180, top: 190, width: 660, height: 540}}>
      <div style={{fontSize: 22, fontWeight: weights.semiBold, color: colors.pine}}>Pendrive</div>
      <div style={{fontFamily: MONO, fontSize: 19, lineHeight: 1.65, marginTop: 22, color: colors.ink, whiteSpace: 'pre'}}>
        <div style={{fontWeight: weights.bold, color: colors.pine}}>E:\resultados\</div>
        <div>├── prova-php-01\</div>
        <div style={{color: colors.greenDark, fontWeight: weights.bold}}>└── prova-php-012\</div>
        <div style={{paddingLeft: 28, color: colors.muted}}>└── LlmMonitor_2026-12-10.jsonl</div>
      </div>
      <div style={{marginTop: 26, fontSize: 15, color: colors.muted, lineHeight: 1.35}}>
        A pasta numerada evita misturar a entrega nova com uma cópia anterior.
      </div>
      <div style={{marginTop: 18, fontSize: 13, fontFamily: MONO, color: colors.greenDark}}>
        robocopy /E /COPY:DAT /R:2 /W:1 /NP
      </div>
    </Panel>
  </SceneFrame>
);
