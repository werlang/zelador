import {Audio} from '@remotion/media';
import type React from 'react';
import {AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CaptionOverlay} from '../components/Captions';
import {colors} from '../theme/tokens';
import {sceneFrameRange, timing, TOTAL_FRAMES} from './timing';
import {Scene01} from '../scenes/Scene01';
import {Scene02} from '../scenes/Scene02';
import {Scene03} from '../scenes/Scene03';
import {Scene05} from '../scenes/Scene05';
import {Scene06} from '../scenes/Scene06';
import {Scene07} from '../scenes/Scene07';
import {Scene08} from '../scenes/Scene08';
import {Scene10} from '../scenes/Scene10';

export type TutorialProps = {
  captions?: boolean;
};

// Cena N do roteiro → componente. Os nomes dos arquivos são históricos (o roteiro antigo tinha 10 cenas).
const SCENES = [Scene01, Scene02, Scene03, Scene05, Scene06, Scene07, Scene08, Scene10];

/** Fade curto dentro do padding declarado, sem mexer na duração da cena. */
const SceneVeil: React.FC<{durationInFrames: number}> = ({durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const opacity = interpolate(
    frame,
    [0, 0.22 * fps, durationInFrames - 0.22 * fps, durationInFrames],
    [0.22, 0, 0, 0.22],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  return <AbsoluteFill style={{background: colors.pine, opacity, pointerEvents: 'none'}} />;
};

export const Tutorial: React.FC<TutorialProps> = ({captions = true}) => {
  const {fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{background: colors.putty}}>
      {timing.scenes.map((scene, index) => {
        const Scene = SCENES[index];
        const {from, durationInFrames} = sceneFrameRange(scene);
        return (
          <Sequence key={scene.number} from={from} durationInFrames={durationInFrames}>
            <Scene scene={scene} />
            <SceneVeil durationInFrames={durationInFrames} />
          </Sequence>
        );
      })}

      {timing.scenes.map((scene) => {
        const {from} = sceneFrameRange(scene);
        return (
          <Audio
            key={`voice-${scene.number}`}
            src={staticFile(scene.audioFile)}
            from={from + Math.round(scene.leadPaddingSeconds * fps)}
          />
        );
      })}
      <Audio src={staticFile('music/zelador-music-mix.wav')} />

      {captions ? <CaptionOverlay /> : null}
    </AbsoluteFill>
  );
};

export const calculateTutorialMetadata = () => ({durationInFrames: TOTAL_FRAMES});
