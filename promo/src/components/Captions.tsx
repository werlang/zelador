import type {Caption} from '@remotion/captions';
import type React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, layout, radii, shadow, typography, weights} from '../theme/tokens';
import {timing} from '../video/timing';

/** Termos compostos que não devem quebrar linha na legenda queimada. */
const COMPOUNDS = [
  'Encerrar processos monitorados durante a sessão',
  'Copiar a prova para a pasta do aluno',
  'Sincronizar extensões do VS Code',
  'Abrir o projeto no VS Code',
  'Pasta de trabalho do aluno',
  'Pasta de origem da prova',
  'Cortar internet (whitelist)',
  'Importar o banco da prova',
  'Registrar dispositivos externos',
  'Copiar o projeto de volta',
  'Encerrar sessão',
  'Preparar sessão',
  'Limpar o computador',
  'Monitorar processos',
  'Pasta de resultados',
  'Iniciar o WAMP',
  'VS Code',
  'Zelador.exe',
  'settings.json',
].sort((a, b) => b.length - a.length);

const displayText = (text: string) => {
  let result = text;
  for (const compound of COMPOUNDS) {
    result = result.split(compound).join(compound.replaceAll(' ', '\u00A0'));
  }
  return result;
};

/** Captions em JSON, com o texto ORIGINAL do roteiro (sem o dicionário de pronúncia). */
export const CAPTIONS: Caption[] = timing.scenes.flatMap((scene) =>
  scene.sentences.map((sentence) => ({
    text: sentence.text,
    // A legenda queimada entra 80 ms antes da fala; o .srt mantém o tempo exato.
    startMs: Math.max(0, Math.round(sentence.start * 1000 - 80)),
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
  const opacity = interpolate(frame, [startFrame - 0.12 * fps, startFrame], [0, 1], {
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
          bottom: layout.captionBottom,
          display: 'flex',
          justifyContent: 'center',
          opacity,
        }}
      >
        <div
          style={{
            maxWidth: layout.captionMaxWidth,
            background: colors.pine,
            color: colors.onPine,
            border: `1px solid ${colors.pineSoft}`,
            borderRadius: radii.card,
            padding: '12px 28px',
            fontFamily: typography.family,
            fontSize: layout.captionFontSize,
            lineHeight: 1.25,
            fontWeight: weights.regular,
            textAlign: 'center',
            boxShadow: shadow.panel,
          }}
        >
          {displayText(caption.text)}
        </div>
      </div>
    </AbsoluteFill>
  );
};
