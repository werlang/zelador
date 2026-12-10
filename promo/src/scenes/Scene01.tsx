import type React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowStage} from '../components/WindowStage';
import {colors, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {PendriveGraphic, SceneFrame} from './common';

export const Scene01: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const titleAt = anchorTime(1, 'title');
  const windowAt = anchorTime(1, 'window');
  const pendriveAt = anchorTime(1, 'pendrive');

  const titleOpacity = 1;
  const windowOpacity = interpolate(frame, [(windowAt - 0.4) * fps, windowAt * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const windowScale = interpolate(frame, [windowAt * fps, (windowAt + 6) * fps], [0.82, 0.86], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pendriveOpacity = interpolate(frame, [(pendriveAt - 0.4) * fps, pendriveAt * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneFrame number={scene.number} title={scene.title} tone="pine">
      <div style={{position: 'absolute', left: 100, top: 238, width: 760, opacity: titleOpacity}}>
        <div style={{fontSize: 14, letterSpacing: 3.2, fontWeight: weights.bold, color: colors.onPineMuted, marginBottom: 14}}>
          TUTORIAL EM PORTUGUÊS
        </div>
        <div style={{fontSize: 146, fontWeight: weights.semiBold, color: colors.onPine, lineHeight: 0.95}}>Zelador</div>
        <div style={{fontSize: 30, color: colors.onPineMuted, lineHeight: 1.25, marginTop: 18}}>
          Preparação e encerramento de sessões de prova
        </div>
        <div style={{display: 'flex', gap: 10, marginTop: 28}}>
          <div style={{border: `1px solid ${colors.onPineMuted}`, padding: '6px 12px', fontSize: 16, color: colors.onPine, borderRadius: 2}}>
            Windows 10/11
          </div>
          <div style={{border: `1px solid ${colors.onPineMuted}`, padding: '6px 12px', fontSize: 16, color: colors.onPine, borderRadius: 2}}>
            roda do pendrive
          </div>
        </div>
      </div>

      <PendriveGraphic style={{position: 'absolute', left: 100, top: 652, opacity: pendriveOpacity}} />

      <WindowStage scale={windowScale} left={1040} top={166} style={{opacity: windowOpacity}} />
    </SceneFrame>
  );
};
