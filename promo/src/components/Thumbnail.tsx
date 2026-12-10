import type React from 'react';
import {AbsoluteFill} from 'remotion';
import {WindowStage} from './WindowStage';
import {colors, typography, weights} from '../theme/tokens';

/** Thumbnail opcional 1280×720: título + janela do Zelador. */
export const Thumbnail: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at 35% 40%, ${colors.greenTint} 0%, ${colors.putty} 72%)`,
      fontFamily: typography.family,
    }}
  >
    <div style={{position: 'absolute', left: 64, top: 210, width: 500}}>
      <div style={{fontSize: 14, letterSpacing: 3, fontWeight: weights.bold, color: colors.greenDark}}>
        TUTORIAL EM PORTUGUÊS
      </div>
      <div style={{fontSize: 66, fontWeight: weights.semiBold, color: colors.pine, lineHeight: 1.05, marginTop: 12}}>
        Como usar o Zelador
      </div>
      <div style={{fontSize: 22, color: colors.muted, marginTop: 16, lineHeight: 1.35}}>
        Prepare e encerre provas práticas direto do pendrive.
      </div>
    </div>
    <WindowStage scale={0.68} left={600} top={110} />
  </AbsoluteFill>
);
