import type React from 'react';
import type {ReactNode} from 'react';
import {colors, radii, space, typography, weights} from '../../theme/tokens';
import {detailBoxStyle, QuietButton, Toggle} from './primitives';

export const SettingCard: React.FC<{
  title: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  highlight?: boolean;
  children?: ReactNode;
}> = ({title, hint, checked, disabled, highlight, children}) => (
  <div
    style={{
      background: colors.paper,
      border: `1px solid ${highlight ? colors.green : colors.line}`,
      borderRadius: radii.card,
      padding: `${space.cardPaddingY}px ${space.cardPaddingX}px`,
      marginBottom: space.cardGap,
      opacity: disabled ? 0.55 : 1,
      boxSizing: 'border-box',
    }}
  >
    <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16}}>
      <div style={{minWidth: 0}}>
        <div style={{fontSize: typography.cardTitle, fontWeight: weights.semiBold, lineHeight: 1.25}}>{title}</div>
        <div style={{fontSize: typography.cardHint, color: colors.muted, marginTop: 2, lineHeight: 1.35}}>{hint}</div>
      </div>
      <div style={{paddingTop: 1, flexShrink: 0}}>
        <Toggle on={checked} />
      </div>
    </div>
    {children}
  </div>
);

export const DetailRow: React.FC<{
  label: string;
  hint: string;
  action: string;
  enabled?: boolean;
}> = ({label, hint, action, enabled = true}) => (
  <div style={detailBoxStyle(enabled)}>
    <div style={{minWidth: 0}}>
      <div style={{fontSize: typography.detailLabel, fontWeight: weights.semiBold, lineHeight: 1.25}}>{label}</div>
      <div style={{fontSize: typography.cardHint, color: colors.muted, marginTop: 2, lineHeight: 1.35}}>{hint}</div>
    </div>
    <div style={{flexShrink: 0}}>
      <QuietButton disabled={!enabled}>{action}</QuietButton>
    </div>
  </div>
);

export const FieldDetail: React.FC<{
  label: string;
  hint: string;
  enabled?: boolean;
  children: ReactNode;
}> = ({label, hint, enabled = true, children}) => (
  <div style={detailBoxStyle(enabled)}>
    <div style={{minWidth: 0}}>
      <div style={{fontSize: typography.detailLabel, fontWeight: weights.semiBold, lineHeight: 1.25}}>{label}</div>
      <div style={{fontSize: typography.cardHint, color: colors.muted, marginTop: 2, lineHeight: 1.35}}>{hint}</div>
    </div>
    <div style={{flexShrink: 0}}>{children}</div>
  </div>
);

export const DependentCard: React.FC<{
  title: string;
  hint: string;
  enabled?: boolean;
  highlight?: boolean;
  children: ReactNode;
}> = ({title, hint, enabled = true, highlight, children}) => (
  <div
    style={{
      background: colors.paper,
      border: `1px solid ${highlight ? colors.green : colors.line}`,
      borderRadius: radii.card,
      padding: `${space.cardPaddingY}px ${space.cardPaddingX}px`,
      marginBottom: space.cardGap,
      opacity: enabled ? 1 : 0.5,
      boxSizing: 'border-box',
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) 260px',
      alignItems: 'center',
      gap: 12,
    }}
  >
    <div style={{minWidth: 0}}>
      <div style={{fontSize: typography.cardTitle, fontWeight: weights.semiBold, lineHeight: 1.25}}>{title}</div>
      <div style={{fontSize: typography.cardHint, color: colors.muted, marginTop: 2, lineHeight: 1.35}}>{hint}</div>
    </div>
    {children}
  </div>
);
