import type React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowStage} from '../components/WindowStage';
import {layout} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {SceneFrame} from './common';

export const Scene03: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const provaAt = anchorTime(3, 'scroll-prova');
  const monitorAt = anchorTime(3, 'scroll-monitoramento');
  const endAt = anchorTime(3, 'scroll-encerramento');

  const scroll = interpolate(
    frame,
    [
      0,
      (provaAt - 0.45) * fps,
      provaAt * fps,
      (monitorAt - 0.45) * fps,
      monitorAt * fps,
      (endAt - 0.45) * fps,
      endAt * fps,
    ],
    [0, 0, 430, 430, 760, 760, 980],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    },
  );

  const highlight =
    frame < provaAt * fps
      ? 'cleanup'
      : frame < monitorAt * fps
        ? 'sourceFolder'
        : frame < endAt * fps
          ? 'monitorProcesses'
          : 'copyBack';

  return (
    <SceneFrame number={scene.number} title={scene.title} titleWidth={250}>
      <WindowStage
        scale={layout.windowFocusScale}
        left={(1920 - 920 * layout.windowFocusScale) / 2}
        top={layout.windowFocusTop}
        scroll={scroll}
        highlight={highlight}
      />
    </SceneFrame>
  );
};
