import type React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowStage} from '../components/WindowStage';
import type {TimingScene} from '../video/timing';
import {SceneFrame} from './common';

export const Scene03: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const progress = frame / durationInFrames;

  const scroll = interpolate(frame, [0.04 * durationInFrames, 0.96 * durationInFrames], [0, 900], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  const highlight =
    progress < 0.3 ? 'cleanup' : progress < 0.55 ? 'sourceFolder' : progress < 0.78 ? 'monitorProcesses' : 'copyBack';

  return (
    <SceneFrame number={scene.number} title={scene.title} titleWidth={210}>
      <WindowStage scale={1.365} left={332.1} top={4} scroll={scroll} highlight={highlight} />
    </SceneFrame>
  );
};
