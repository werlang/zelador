import type React from 'react';
import {AbsoluteFill} from 'remotion';
import {colors, shadow} from '../theme/tokens';
import {ZeladorWindow} from './zelador/ZeladorWindow';

/**
 * Still da janela do Zelador sobre um fundo sóbrio.
 * A janela é recriada em 920×680 (native/App.xaml:4-10) e centralizada em 1920×1080.
 */
export const WindowStill: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at 50% 38%, ${colors.greenTint} 0%, ${colors.putty} 68%)`,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <div style={{boxShadow: shadow.window}}>
      <ZeladorWindow />
    </div>
  </AbsoluteFill>
);
