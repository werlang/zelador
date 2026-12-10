import type React from 'react';
import {Img} from 'remotion';
import {colors, consoleColors, typography, weights} from '../theme/tokens';

export type TitleBarVariant = 'pine' | 'console' | 'light';

const palette = (variant: TitleBarVariant) => {
  if (variant === 'console') {
    return {
      background: consoleColors.bar,
      border: consoleColors.background,
      text: consoleColors.text,
      control: consoleColors.muted,
    };
  }
  if (variant === 'light') {
    return {background: colors.putty, border: colors.line, text: colors.ink, control: colors.muted};
  }
  return {background: colors.pine, border: colors.pineSoft, text: colors.onPine, control: colors.onPineMuted};
};

const Control: React.FC<{kind: 'minimize' | 'maximize' | 'close'; color: string; height: number}> = ({
  kind,
  color,
  height,
}) => (
  <div style={{width: 46, height, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
    {kind === 'minimize' ? <div style={{width: 10, height: 1, background: color}} /> : null}
    {kind === 'maximize' ? <div style={{width: 9, height: 9, border: `1px solid ${color}`}} /> : null}
    {kind === 'close' ? (
      <div style={{position: 'relative', width: 10, height: 10}}>
        <div style={{position: 'absolute', top: 4.5, left: -1, width: 12, height: 1, background: color, rotate: '45deg'}} />
        <div style={{position: 'absolute', top: 4.5, left: -1, width: 12, height: 1, background: color, rotate: '-45deg'}} />
      </div>
    ) : null}
  </div>
);

/**
 * Barra de título única, estilo Windows: título à esquerda e
 * minimizar/maximizar/fechar à direita. Usada na janela do Zelador, nos
 * consoles e nos cartões de navegador (sem as bolinhas do macOS).
 */
export const WindowsTitleBar: React.FC<{
  title: string;
  variant?: TitleBarVariant;
  iconSrc?: string;
  height?: number;
}> = ({title, variant = 'pine', iconSrc, height = 32}) => {
  const p = palette(variant);
  return (
    <div
      style={{
        height,
        background: p.background,
        borderBottom: `1px solid ${p.border}`,
        display: 'flex',
        alignItems: 'center',
        paddingLeft: 12,
        gap: 8,
        boxSizing: 'border-box',
        flexShrink: 0,
      }}
    >
      {iconSrc ? <Img src={iconSrc} style={{width: 16, height: 16}} /> : null}
      <div
        style={{
          fontSize: 12,
          color: p.text,
          fontFamily: typography.family,
          fontWeight: weights.regular,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {title}
      </div>
      <div style={{marginLeft: 'auto', display: 'flex', height: '100%'}}>
        <Control kind="minimize" color={p.control} height={height} />
        <Control kind="maximize" color={p.control} height={height} />
        <Control kind="close" color={p.control} height={height} />
      </div>
    </div>
  );
};
