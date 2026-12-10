import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowStage} from '../components/WindowStage';
import {QuietButton} from '../components/zelador/primitives';
import {colors, layout, radii, shadow, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, SceneFrame} from './common';

const CODE = [
  {number: 1, text: '{'},
  {number: 2, text: '  "version": "0.3.3",'},
  {number: 3, text: '  "cleanup": true,'},
  {number: 4, text: '  "syncExtensions": true,'},
  {number: 5, text: '}'},
];

export const Scene09: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const editorAt = anchorTime(9, 'editor');
  const fade = interpolate(frame, [(editorAt - 0.6) * fps, editorAt * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const windowOpacity = fade > 0.5 ? 0 : 1 - fade * 2;
  const editorOpacity = fade;

  return (
    <SceneFrame number={scene.number} title={scene.title} titleWidth={210}>
      <WindowStage
        scale={layout.windowFocusScale}
        left={(1920 - 920 * layout.windowFocusScale) / 2}
        top={layout.windowFocusTop}
        style={{opacity: windowOpacity}}
        banner={{
          kind: 'error',
          title: 'settings.json inválido',
          text: 'O arquivo não será sobrescrito. Corrija-o e recarregue.',
          showReload: true,
          showRetry: false,
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 260,
          top: 170,
          width: 1400,
          opacity: editorOpacity,
        }}
      >
        <Panel style={{padding: 0, overflow: 'hidden', boxShadow: shadow.window}}>
          <div
            style={{
              height: 44,
              background: colors.pine,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 18px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{fontFamily: MONO, fontSize: 15, color: colors.onPine}}>config/settings.json</div>
            <QuietButton>Recarregar</QuietButton>
          </div>
          <div style={{background: colors.paper, padding: '22px 26px', fontFamily: MONO, fontSize: 24, lineHeight: 1.7}}>
            {CODE.map((line) => (
              <div key={line.number} style={{display: 'flex', gap: 22}}>
                <div style={{width: 22, color: colors.lineStrong, textAlign: 'right'}}>{line.number}</div>
                <div style={{color: colors.ink}}>
                  {line.number === 4 ? (
                    <>
                      {'  "syncExtensions": true'}
                      <span
                        style={{
                          color: colors.danger,
                          fontWeight: weights.bold,
                          borderBottom: `3px solid ${colors.danger}`,
                        }}
                      >
                        ,
                      </span>
                    </>
                  ) : (
                    line.text
                  )}
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <div style={{display: 'flex', gap: 10, marginTop: 18, alignItems: 'center'}}>
          <div
            style={{
              background: colors.dangerBg,
              border: `1px solid ${colors.danger}`,
              color: colors.danger,
              borderRadius: radii.control,
              padding: '8px 12px',
              fontSize: 16,
              fontWeight: weights.semiBold,
            }}
          >
            settings.json inválido
          </div>
          <div style={{fontSize: 16, color: colors.muted}}>
            O arquivo não será sobrescrito. Corrija-o e recarregue.
          </div>
        </div>
      </div>
    </SceneFrame>
  );
};
