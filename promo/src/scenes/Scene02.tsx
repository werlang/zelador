import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, radii, weights} from '../theme/tokens';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, PendriveGraphic, SceneFrame} from './common';

const TREE = [
  'E:\\',
  '├── Zelador.exe',
  '├── bin/',
  '├── config/',
  '└── prova-php-01/',
  '    ├── index.php',
  '    └── banco.sql',
];

export const Scene02: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = interpolate(frame, [1.2 * fps, 5.5 * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const treeOpacity = (index: number) =>
    interpolate(frame, [(2.2 + index * 0.45) * fps, (2.2 + index * 0.45) * fps + 0.4 * fps], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const arrowWidth = interpolate(frame, [4.5 * fps, 6.2 * fps], [0, 150], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <Panel style={{position: 'absolute', left: 80, top: 190, width: 760, height: 430}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
          <div style={{width: 9, height: 9, borderRadius: '50%', background: colors.lineStrong}} />
          <div style={{width: 9, height: 9, borderRadius: '50%', background: colors.lineStrong}} />
          <div style={{width: 9, height: 9, borderRadius: '50%', background: colors.lineStrong}} />
          <div style={{fontSize: 15, color: colors.muted, marginLeft: 8, fontFamily: MONO}}>Releases</div>
        </div>
        <div style={{fontFamily: MONO, fontSize: 21, color: colors.pine, marginTop: 22, lineHeight: 1.35}}>
          github.com/werlang/zelador/releases
        </div>
        <div
          style={{
            marginTop: 26,
            border: `1px solid ${colors.line}`,
            borderRadius: radii.control,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            background: colors.putty,
          }}
        >
          <div
            style={{
              width: 54,
              height: 62,
              border: `2px solid ${colors.green}`,
              background: colors.paper,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: MONO,
              fontSize: 12,
              fontWeight: weights.bold,
              color: colors.greenDark,
            }}
          >
            ZIP
          </div>
          <div style={{minWidth: 0}}>
            <div style={{fontFamily: MONO, fontSize: 21, color: colors.ink}}>Zelador-v0.3.3.zip</div>
            <div style={{fontSize: 14, color: colors.muted, marginTop: 3}}>extrair no pendrive</div>
          </div>
        </div>
        <div style={{height: 8, background: colors.line, borderRadius: 4, marginTop: 28, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${progress * 100}%`, background: colors.green}} />
        </div>
      </Panel>

      <div
        style={{
          position: 'absolute',
          left: 858,
          top: 388,
          width: arrowWidth,
          height: 2,
          background: colors.green,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 1000,
          top: 378,
          width: 18,
          height: 18,
          borderTop: `2px solid ${colors.green}`,
          borderRight: `2px solid ${colors.green}`,
          rotate: '45deg',
          opacity: arrowWidth > 120 ? 1 : 0,
        }}
      />

      <Panel style={{position: 'absolute', left: 1030, top: 170, width: 810, height: 650}}>
        <div style={{fontSize: 22, fontWeight: weights.semiBold, color: colors.pine}}>Pendrive</div>
        <PendriveGraphic style={{marginTop: 22}} label="ZELADOR" />
        <div style={{marginTop: 34, fontFamily: MONO, fontSize: 21, lineHeight: 1.6, color: colors.ink}}>
          {TREE.map((line, index) => (
            <div
              key={line}
              style={{
                opacity: treeOpacity(index),
                color: line === 'E:\\' ? colors.pine : colors.ink,
                fontWeight: line === 'E:\\' ? weights.bold : weights.regular,
                whiteSpace: 'pre',
              }}
            >
              {line}
            </div>
          ))}
        </div>
      </Panel>
    </SceneFrame>
  );
};
