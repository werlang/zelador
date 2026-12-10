import type React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowsTitleBar} from '../components/WindowsTitleBar';
import {colors, consoleColors, radii, shadow, typography, weights} from '../theme/tokens';

export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export const SceneFrame: React.FC<{
  number: number;
  title: string;
  tone?: 'light' | 'pine';
  titleWidth?: number;
  children: React.ReactNode;
}> = ({number, title, tone = 'light', titleWidth = 760, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const labelOpacity = interpolate(frame, [0, 0.6 * fps, 4 * fps, 5 * fps], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pine = tone === 'pine';

  return (
    <AbsoluteFill
      style={{
        background: pine
          ? `linear-gradient(135deg, ${colors.pine} 0%, ${colors.pineSoft} 100%)`
          : `linear-gradient(135deg, ${colors.paper} 0%, ${colors.putty} 100%)`,
        fontFamily: typography.family,
        color: pine ? colors.onPine : colors.ink,
        overflow: 'hidden',
      }}
    >
      <div style={{position: 'absolute', left: 72, top: 52, opacity: labelOpacity}}>
        <div
          style={{
            fontSize: 13,
            letterSpacing: 2.4,
            fontWeight: weights.bold,
            color: pine ? colors.onPineMuted : colors.muted,
          }}
        >
          CAPÍTULO {String(number).padStart(2, '0')}
        </div>
        <div
          style={{
            fontSize: 30,
            fontWeight: weights.semiBold,
            color: pine ? colors.onPine : colors.pine,
            marginTop: 6,
            lineHeight: 1.15,
            maxWidth: titleWidth,
          }}
        >
          {title}
        </div>
      </div>
      {children}
    </AbsoluteFill>
  );
};

export const Panel: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({children, style}) => (
  <div
    style={{
      background: colors.paper,
      border: `1px solid ${colors.line}`,
      borderRadius: radii.card,
      boxShadow: shadow.panel,
      padding: 24,
      boxSizing: 'border-box',
      ...style,
    }}
  >
    {children}
  </div>
);

export const PanelTitle: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{fontSize: 24, fontWeight: weights.semiBold, lineHeight: 1.2, ...style}}>{children}</div>
);

export const MonoText: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({children, size = 20, color = colors.ink, style}) => (
  <div style={{fontFamily: MONO, fontSize: size, color, lineHeight: 1.55, ...style}}>{children}</div>
);

type ConsoleLine = string | {text: string; color?: string};

export const ConsolePanel: React.FC<{
  title?: string;
  lines: ConsoleLine[];
  lineTimes?: number[];
  fontSize?: number;
  style?: React.CSSProperties;
}> = ({title = 'C:\\Windows\\System32\\cmd.exe', lines, lineTimes, fontSize = 20, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        background: consoleColors.background,
        border: `1px solid ${consoleColors.bar}`,
        borderRadius: radii.card,
        overflow: 'hidden',
        boxShadow: shadow.panel,
        ...style,
      }}
    >
      <WindowsTitleBar title={title} variant="console" height={30} />
      <div style={{padding: '18px 20px', fontFamily: MONO, fontSize, lineHeight: 1.55, color: consoleColors.text}}>
        {lines.map((line, index) => {
          const text = typeof line === 'string' ? line : line.text;
          const color = typeof line === 'string' ? consoleColors.text : line.color ?? consoleColors.text;
          const start = lineTimes?.[index];
          const opacity =
            start === undefined
              ? 1
              : interpolate(frame, [start * fps - 0.35 * fps, start * fps], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                });
          return (
            <div key={`${index}-${text}`} style={{color, whiteSpace: 'pre-wrap', opacity}}>
              {text}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const FileCard: React.FC<{
  name: string;
  lines: string[];
  active?: boolean;
  titleSize?: number;
  lineSize?: number;
  style?: React.CSSProperties;
}> = ({name, lines, active = false, titleSize = 19, lineSize = 15, style}) => (
  <div
    style={{
      background: colors.paper,
      border: `${active ? 2 : 1}px solid ${active ? colors.green : colors.line}`,
      borderRadius: radii.card,
      padding: '16px 18px',
      boxShadow: active ? shadow.panel : 'none',
      boxSizing: 'border-box',
      ...style,
    }}
  >
    <div style={{fontFamily: MONO, fontSize: titleSize, fontWeight: weights.semiBold, color: colors.pine, marginBottom: 8}}>
      {name}
    </div>
    <div style={{fontFamily: MONO, fontSize: lineSize, lineHeight: 1.55, color: colors.ink}}>
      {lines.map((line, index) => (
        <div key={`${index}-${line}`} style={{color: line.trimStart().startsWith('#') ? colors.muted : colors.ink}}>
          {line}
        </div>
      ))}
    </div>
  </div>
);

export const PendriveGraphic: React.FC<{style?: React.CSSProperties; label?: string}> = ({
  style,
  label = 'ZELADOR',
}) => (
  <div style={{display: 'flex', alignItems: 'center', ...style}}>
    <div
      style={{
        width: 62,
        height: 48,
        background: colors.lineStrong,
        borderRadius: '6px 0 0 6px',
        border: `1px solid ${colors.muted}`,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 4,
        paddingLeft: 6,
      }}
    >
      {[0, 1, 2, 3].map((contact) => (
        <div key={contact} style={{width: 22, height: 4, background: colors.amber, borderRadius: 1}} />
      ))}
    </div>
    <div
      style={{
        width: 196,
        height: 92,
        background: colors.pine,
        border: `1px solid ${colors.pineSoft}`,
        borderRadius: '0 14px 14px 0',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingLeft: 22,
        gap: 6,
        boxSizing: 'border-box',
      }}
    >
      <div style={{fontSize: 14, letterSpacing: 3, fontWeight: weights.bold, color: colors.onPine}}>{label}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
        <div style={{width: 8, height: 8, borderRadius: '50%', background: colors.green}} />
        <div style={{fontSize: 10, color: colors.onPineMuted}}>USB</div>
      </div>
    </div>
  </div>
);

export type TimelineStep = {
  time: number;
  title: string;
  detail?: string;
  color?: string;
};

export const Timeline: React.FC<{
  steps: TimelineStep[];
  style?: React.CSSProperties;
  titleSize?: number;
  detailSize?: number;
}> = ({steps, style, titleSize = 22, detailSize = 16}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  return (
    <div style={{position: 'relative', ...style}}>
      <div
        style={{
          position: 'absolute',
          left: 9,
          top: 10,
          bottom: 10,
          width: 2,
          background: colors.line,
        }}
      />
      {steps.map((step, index) => {
        const start = step.time * fps;
        const revealed = interpolate(frame, [start - 0.35 * fps, start], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const opacity = 0.2 + 0.8 * revealed;
        const translate = interpolate(frame, [start, start + 0.45 * fps], [14, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <div
            key={`${index}-${step.title}`}
            style={{
              position: 'relative',
              paddingLeft: 34,
              marginBottom: 20,
              opacity,
              translate: `0px ${translate}px`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 4,
                top: 4,
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: step.color ?? colors.green,
                border: `2px solid ${colors.paper}`,
                boxSizing: 'border-box',
              }}
            />
            <div
              style={{
                fontFamily: MONO,
                fontSize: titleSize,
                color: colors.pine,
                lineHeight: 1.25,
                fontWeight: weights.semiBold,
              }}
            >
              {step.title}
            </div>
            {step.detail ? (
              <div style={{fontSize: detailSize, color: colors.muted, lineHeight: 1.35, marginTop: 3}}>{step.detail}</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
