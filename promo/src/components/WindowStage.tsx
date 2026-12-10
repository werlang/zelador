import type React from 'react';
import {colors, shadow} from '../theme/tokens';
import {ZeladorWindow, type ZeladorWindowProps} from './zelador/ZeladorWindow';

/**
 * Posiciona a janela lógica de 920×712 no quadro, aplicando a escala CSS.
 * A origem é o canto superior esquerdo para o cálculo de zoom/pan ser direto.
 */
export const WindowStage: React.FC<
  {
    scale: number;
    left: number;
    top: number;
    style?: React.CSSProperties;
  } & Pick<
    ZeladorWindowProps,
    'scroll' | 'highlight' | 'banner' | 'mode' | 'switches' | 'fields' | 'projectPath' | 'version' | 'impactSummary'
  >
> = ({scale, left, top, style, ...windowProps}) => (
  <div
    style={{
      position: 'absolute',
      left,
      top,
      width: 920,
      height: 712,
      transform: `scale(${scale})`,
      transformOrigin: 'top left',
      boxShadow: shadow.window,
      border: `1px solid ${colors.lineStrong}`,
      boxSizing: 'border-box',
      ...style,
    }}
  >
    <ZeladorWindow {...windowProps} />
  </div>
);
