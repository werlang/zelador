import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowsTitleBar} from '../components/WindowsTitleBar';
import {colors, radii, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, PendriveGraphic, SceneFrame} from './common';

// Zelador numa pasta própria; a prova fica separada, na raiz do pendrive
// (setup_session.bat:161-162 usa a letra da unidade + o nome da pasta).
const TREE = [
  'E:\\',
  '├── Zelador/',
  '│   ├── Zelador.exe',
  '│   ├── bin/',
  '│   └── config/',
  '└── prova-php-01/',
  '    ├── index.php',
  '    └── banco.sql',
];
const EXE_LINE = 2;
const PROVA_LINE = 5;

export const Scene02: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const downloadAt = anchorTime(2, 'download');
  const treeAt = anchorTime(2, 'tree');
  const bancoAt = anchorTime(2, 'banco');
  const openAt = anchorTime(2, 'open');

  const progress = interpolate(frame, [downloadAt * fps, (treeAt - 0.2) * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const treeOpacity = (index: number) =>
    interpolate(frame, [(treeAt + index * 0.18) * fps, (treeAt + index * 0.18 + 0.35) * fps], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const arrowWidth = interpolate(frame, [downloadAt * fps, (treeAt + 0.4) * fps], [0, 150], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      <Panel style={{position: 'absolute', left: 80, top: 290, width: 760, height: 300, padding: 0, overflow: 'hidden'}}>
        <WindowsTitleBar title="navegador" variant="light" height={30} />
        <div style={{padding: '20px 24px'}}>
          <div style={{fontFamily: MONO, fontSize: 17, color: colors.muted}}>Releases</div>
          <div style={{fontFamily: MONO, fontSize: 23, color: colors.pine, marginTop: 14, lineHeight: 1.3}}>
            github.com/werlang/zelador/releases
          </div>
          <div
            style={{
              marginTop: 20,
              border: `1px solid ${colors.line}`,
              borderRadius: radii.control,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              background: colors.putty,
            }}
          >
            <div
              style={{
                width: 50,
                height: 58,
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
            <div style={{fontFamily: MONO, fontSize: 22, color: colors.ink}}>Zelador-v0.3.3.zip</div>
          </div>
          <div style={{height: 8, background: colors.line, borderRadius: 4, marginTop: 20, overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${progress * 100}%`, background: colors.green}} />
          </div>
        </div>
      </Panel>

      <div style={{position: 'absolute', left: 858, top: 442, width: arrowWidth, height: 2, background: colors.green}} />
      <div
        style={{
          position: 'absolute',
          left: 1000,
          top: 432,
          width: 18,
          height: 18,
          borderTop: `2px solid ${colors.green}`,
          borderRight: `2px solid ${colors.green}`,
          rotate: '45deg',
          opacity: arrowWidth > 120 ? 1 : 0,
        }}
      />

      <Panel style={{position: 'absolute', left: 1030, top: 190, width: 810, height: 600}}>
        <div style={{fontSize: 24, fontWeight: weights.semiBold, color: colors.pine}}>Pendrive</div>
        <PendriveGraphic style={{marginTop: 20}} label="ZELADOR" />
        <div style={{marginTop: 32, fontFamily: MONO, fontSize: 22, lineHeight: 1.6, color: colors.ink}}>
          {TREE.map((line, index) => {
            const isBanco = index === TREE.length - 1 && frame >= bancoAt * fps;
            const isExe = index === EXE_LINE && frame >= openAt * fps;
            const isProva = index === PROVA_LINE && frame >= (treeAt + 0.9) * fps && frame < bancoAt * fps;
            return (
              <div
                key={line}
                style={{
                  opacity: treeOpacity(index),
                  color: isBanco || isExe || isProva ? colors.greenDark : line === 'E:\\' ? colors.pine : colors.ink,
                  fontWeight: isBanco || isExe || isProva || line === 'E:\\' ? weights.bold : weights.regular,
                  whiteSpace: 'pre',
                }}
              >
                {line}
              </div>
            );
          })}
        </div>
      </Panel>
    </SceneFrame>
  );
};
