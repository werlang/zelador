import type React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, radii, shadow, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {MONO, Panel, SceneFrame} from './common';

/**
 * Cena final: atualização automática pelo próprio app, link do Releases e despedida.
 * O botão reproduz o texto de SessionApp.ps1:729 ("Atualização v<versão> · Baixar").
 */
export const Scene10: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const updateAt = anchorTime(7, 'update');
  const releaseAt = anchorTime(7, 'release-card');
  const closingAt = anchorTime(7, 'closing');
  const fade = (at: number) =>
    interpolate(frame, [(at - 0.3) * fps, (at + 0.3) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const buttonIn = spring({frame: frame - Math.round((updateAt + 0.8) * fps), fps, config: {damping: 14}});
  const pulse = 0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 1.6);

  return (
    <SceneFrame number={scene.number} title={scene.title} tone="pine">
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 190,
          width: 1000,
          height: 190,
          background: colors.pine,
          border: `1px solid ${colors.onPineMuted}`,
          borderRadius: radii.card,
          boxShadow: shadow.window,
          padding: '34px 40px',
          boxSizing: 'border-box',
          opacity: fade(updateAt),
        }}
      >
        <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
          <div style={{fontSize: 48, fontWeight: weights.semiBold, color: colors.onPine}}>Zelador</div>
          <div style={{fontSize: 22, color: colors.onPineMuted}}>v0.3.3</div>
        </div>
        <div style={{fontSize: 22, color: colors.onPineMuted, marginTop: 6}}>Preparação e encerramento de sessões de prova</div>
        <div
          style={{
            position: 'absolute',
            right: 34,
            top: 30,
            fontSize: 20,
            color: colors.onPine,
            background: colors.updateBg,
            border: `1px solid ${colors.updateBorder}`,
            borderRadius: radii.control,
            padding: '7px 16px',
            opacity: buttonIn,
            transform: `scale(${0.9 + 0.1 * buttonIn})`,
            boxShadow: `0 0 0 ${4 + 6 * pulse}px rgba(244, 241, 232, ${0.12 * buttonIn})`,
          }}
        >
          Atualização v0.3.4 · Baixar
        </div>
      </div>
      <div style={{position: 'absolute', left: 120, top: 400, width: 1000, fontSize: 24, color: colors.onPineMuted, lineHeight: 1.45, opacity: fade(updateAt + 1.2)}}>
        Atualiza direto no pendrive e mantém suas configurações.
      </div>

      <Panel style={{position: 'absolute', left: 120, top: 520, width: 1000, height: 250, opacity: fade(releaseAt)}}>
        <div style={{fontSize: 15, letterSpacing: 2.4, fontWeight: weights.bold, color: colors.muted}}>BAIXE O ZELADOR</div>
        <div style={{fontFamily: MONO, fontSize: 34, color: colors.pine, lineHeight: 1.3, marginTop: 18}}>
          github.com/werlang/zelador
        </div>
        <div style={{marginTop: 24, borderTop: `1px solid ${colors.line}`, paddingTop: 20, display: 'flex', alignItems: 'center', gap: 14}}>
          <div
            style={{
              width: 46,
              height: 54,
              border: `2px solid ${colors.green}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: MONO,
              fontSize: 11,
              fontWeight: weights.bold,
              color: colors.greenDark,
            }}
          >
            ZIP
          </div>
          <div style={{fontFamily: MONO, fontSize: 24, color: colors.ink}}>Releases → Zelador-v0.3.3.zip</div>
        </div>
      </Panel>

      <div
        style={{
          position: 'absolute',
          left: 1240,
          top: 470,
          fontSize: 92,
          fontWeight: weights.semiBold,
          color: colors.onPine,
          opacity: fade(closingAt),
        }}
      >
        Boa prova!
      </div>
    </SceneFrame>
  );
};
