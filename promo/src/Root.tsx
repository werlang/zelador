import type React from 'react';
import {Composition, Still} from 'remotion';
import {Tutorial} from './components/Tutorial';
import {WindowStill} from './components/WindowStill';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Tutorial"
      component={Tutorial}
      durationInFrames={300}
      fps={30}
      width={1920}
      height={1080}
    />
    <Still id="WindowStill" component={WindowStill} width={1920} height={1080} />
  </>
);
