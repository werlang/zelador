import {Guide, guideFrames} from './video/Guide';
import {Presentation, presentationFrames} from './video/Presentation';
import type React from 'react';
import {Composition, Still} from 'remotion';
import {Thumbnail} from './components/Thumbnail';
import {WindowStill} from './components/WindowStill';
import {calculateTutorialMetadata, Tutorial, type TutorialProps} from './video/Tutorial';
import {TOTAL_FRAMES} from './video/timing';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Guia" component={Guide} durationInFrames={guideFrames} fps={30} width={1920} height={1080} />
    <Composition
      id="Apresentacao"
      component={Presentation}
      durationInFrames={presentationFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Tutorial"
      component={Tutorial}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{captions: true} satisfies TutorialProps}
      calculateMetadata={calculateTutorialMetadata}
    />
    <Still id="WindowStill" component={WindowStill} width={1920} height={1080} />
    <Still id="Thumbnail" component={Thumbnail} width={1280} height={720} />
  </>
);
