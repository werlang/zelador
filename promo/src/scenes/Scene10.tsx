import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, PendriveGraphic, SceneFrame} from './common';

export const Scene10: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ejectAt = anchorTime(10, 'eject');
  const ejectOpacity = interpolate(frame, [ejectAt * fps, (ejectAt + 0.6) * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const releaseOpacity = 1;
  const closingOpacity = 1;

  return (
    <SceneFrame number={scene.number} title={scene.title} tone="pine">
      <div style={{position: 'absolute', left: 120, top: 360, opacity: ejectOpacity}}>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 34}}>
          <div
            style={{
              width: 0,
              height: 0,
              borderLeft: '26px solid transparent',
              borderRight: '26px solid transparent',
              borderBottom: `34px solid ${colors.onPine}`,
            }}
          />
          <div style={{width: 70, height: 4, background: colors.onPine, marginTop: 10}} />
        </div>
        <PendriveGraphic label="ZELADOR" style={{scale: 1.35, transformOrigin: 'left center'}} />
        <div style={{marginTop: 40, fontSize: 18, color: colors.onPineMuted}}>pendrive</div>
      </div>

      <Panel style={{position: 'absolute', left: 860, top: 300, width: 940, height: 320, opacity: releaseOpacity}}>
        <div style={{fontSize: 13, letterSpacing: 2.4, fontWeight: weights.bold, color: colors.muted}}>
          VERSÃO MAIS RECENTE
        </div>
        <div style={{fontFamily: MONO, fontSize: 30, color: colors.pine, lineHeight: 1.3, marginTop: 16}}>
          github.com/werlang/zelador/releases
        </div>
        <div style={{marginTop: 26, borderTop: `1px solid ${colors.line}`, paddingTop: 20, display: 'flex', alignItems: 'center', gap: 14}}>
          <div
            style={{
              width: 54,
              height: 62,
              border: `2px solid ${colors.green}`,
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
          <div style={{fontFamily: MONO, fontSize: 24, color: colors.ink}}>Zelador-v0.3.3.zip</div>
        </div>
        <div style={{marginTop: 22, fontSize: 20, color: colors.muted, lineHeight: 1.4}}>
          Baixe a versão mais recente e extraia no pendrive.
        </div>
      </Panel>

      <div style={{position: 'absolute', left: 120, top: 800, fontSize: 26, color: colors.onPineMuted, opacity: closingOpacity}}>
        Bom trabalho, e boa prova!
      </div>
    </SceneFrame>
  );
};
