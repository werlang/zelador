import type {Caption} from '@remotion/captions';
import type React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, radii, typography, weights} from '../theme/tokens';
import {timing} from '../video/timing';

/** Captions em JSON, com o texto ORIGINAL do roteiro (sem o dicionário de pronúncia). */
export const CAPTIONS: Caption[] = timing.scenes.flatMap((scene) =>
  scene.sentences.map((sentence) => ({
    text: sentence.text,
    startMs: Math.round(sentence.start * 1000),
    endMs: Math.round(sentence.end * 1000),
    timestampMs: null,
    confidence: null,
  })),
);

export const CaptionOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const caption = CAPTIONS.find((item) => timeMs >= item.startMs && timeMs < item.endMs);
  if (!caption) return null;

  const startFrame = (caption.startMs / 1000) * fps;
  const endFrame = (caption.endMs / 1000) * fps;
  const opacity = interpolate(frame, [startFrame, startFrame + 0.12 * fps, endFrame - 0.12 * fps, endFrame], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          justifyContent: 'center',
          opacity,
        }}
      >
        <div
          style={{
            maxWidth: 1660,
            background: colors.pine,
            color: colors.onPine,
            border: `1px solid ${colors.pineSoft}`,
            borderRadius: radii.card,
            padding: '14px 30px',
            fontFamily: typography.family,
            fontSize: 30,
            lineHeight: 1.28,
            fontWeight: weights.regular,
            textAlign: 'center',
            boxShadow: '0 10px 40px rgba(19, 59, 49, 0.24)',
          }}
        >
          {caption.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
