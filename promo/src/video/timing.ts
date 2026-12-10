import raw from '../generated/timing.json';

export type TimingSentence = {
  text: string;
  start: number;
  end: number;
};

export type TimingScene = {
  number: number;
  title: string;
  audioFile: string;
  source: 'gemini' | 'recorded';
  audioDuration: number;
  paddingSeconds: number;
  leadPaddingSeconds: number;
  duration: number;
  start: number;
  end: number;
  sentences: TimingSentence[];
};

export type Timing = {
  fps: number;
  voice: string;
  sentencePauseSeconds: number;
  paddingSeconds: number;
  totalDuration: number;
  totalSentences: number;
  scenes: TimingScene[];
};

export const timing = raw as unknown as Timing;
export const FPS = timing.fps;
export const TOTAL_FRAMES = Math.round(timing.totalDuration * FPS);

export const sceneFrameRange = (scene: TimingScene) => {
  const from = Math.round(scene.start * FPS);
  const end = Math.round(scene.end * FPS);
  return {from, durationInFrames: end - from};
};
