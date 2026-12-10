import type React from 'react';
import {AbsoluteFill} from 'remotion';
import {colors, shadow} from '../theme/tokens';
import {ZeladorWindow} from './zelador/ZeladorWindow';

/**
 * Still da janela do Zelador sobre um fundo sóbrio.
 * A janela é recriada em 920×712 (920 de largura + 32 da barra de título) e
 * ampliada 1,4× para 1288×996,8: 92% da altura de 1080p e dica efetiva de 15,4 px.
 */
export const WindowStill: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at 50% 38%, ${colors.greenTint} 0%, ${colors.putty} 68%)`,
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: 316,
        top: 41.6,
        width: 920,
        height: 712,
        scale: 1.4,
        transformOrigin: 'top left',
        boxShadow: shadow.window,
      }}
    >
      <ZeladorWindow />
    </div>
  </AbsoluteFill>
);
