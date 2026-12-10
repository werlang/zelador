import type React from 'react';
import type {ReactNode} from 'react';
import {colors, radii, space, typography, weights} from '../../theme/tokens';

export const Toggle: React.FC<{on: boolean}> = ({on}) => (
  <div style={{width: 44, height: 26, display: 'flex', alignItems: 'center'}}>
    <div
      style={{
        width: 44,
        height: 24,
        borderRadius: radii.toggle,
        background: on ? colors.green : colors.lineStrong,
        display: 'flex',
        alignItems: 'center',
        justifyContent: on ? 'flex-end' : 'flex-start',
        padding: '0 3px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{width: 18, height: 18, borderRadius: '50%', background: colors.paper}} />
    </div>
  </div>
);

export const QuietButton: React.FC<{children: ReactNode; disabled?: boolean}> = ({children, disabled}) => (
  <div
    style={{
      border: `1px solid ${colors.lineStrong}`,
      borderRadius: radii.control,
      background: 'transparent',
      padding: '6px 12px',
      minHeight: 32,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: colors.ink,
      fontFamily: typography.family,
      fontSize: typography.button,
      opacity: disabled ? 0.55 : 1,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </div>
);

export const LinkButton: React.FC<{children: ReactNode}> = ({children}) => (
  <div
    style={{
      borderBottom: `1px solid ${colors.lineStrong}`,
      padding: '3px 0',
      minHeight: 24,
      display: 'inline-flex',
      alignItems: 'center',
      color: colors.greenDark,
      fontFamily: typography.family,
      fontSize: 12,
      width: 'fit-content',
    }}
  >
    {children}
  </div>
);

export const PrimaryButton: React.FC<{children: ReactNode}> = ({children}) => (
  <div
    style={{
      background: colors.green,
      border: `1px solid ${colors.green}`,
      borderRadius: radii.control,
      padding: '8px 18px',
      minHeight: 38,
      minWidth: 170,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: colors.onPine,
      fontFamily: typography.family,
      fontSize: typography.button,
      fontWeight: weights.semiBold,
    }}
  >
    {children}
  </div>
);

export const Field: React.FC<{
  value: string;
  placeholder?: string;
  disabled?: boolean;
  width?: number;
}> = ({value, placeholder, disabled, width = 260}) => (
  <div
    style={{
      width,
      minHeight: 36,
      border: `1px solid ${colors.lineStrong}`,
      borderRadius: radii.field,
      background: disabled ? colors.putty : colors.paper,
      padding: '0 9px',
      display: 'flex',
      alignItems: 'center',
      color: value ? colors.ink : colors.muted,
      opacity: value ? 1 : 0.75,
      fontSize: typography.field,
      fontFamily: typography.family,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    }}
  >
    {value || placeholder || ''}
  </div>
);

export const GroupHeader: React.FC<{children: ReactNode}> = ({children}) => (
  <div
    style={{
      fontSize: typography.groupHeader,
      fontWeight: weights.bold,
      color: colors.muted,
      margin: '16px 2px 7px',
      letterSpacing: 0,
    }}
  >
    {children}
  </div>
);

export const Scrollbar: React.FC<{scroll: number}> = ({scroll}) => {
  const viewport = 548;
  const content = 1440;
  const thumb = Math.max(60, (viewport * viewport) / content);
  const maxScroll = Math.max(1, content - viewport);
  const top = 4 + (Math.min(scroll, maxScroll) / maxScroll) * (viewport - thumb - 8);
  return (
    <div
      style={{
        position: 'absolute',
        top: 3,
        right: 4,
        bottom: 3,
        width: 10,
        background: colors.paper,
        borderLeft: `1px solid ${colors.line}`,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 2,
          top,
          width: 6,
          height: thumb,
          borderRadius: 3,
          background: colors.lineStrong,
        }}
      />
    </div>
  );
};

export const detailBoxStyle = (enabled: boolean) => ({
  marginTop: space.detailIndent,
  padding: '2px 0 2px 12px',
  borderLeft: `2px solid ${enabled ? colors.green : colors.line}`,
  opacity: enabled ? 1 : 0.45,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
});
