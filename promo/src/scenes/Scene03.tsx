import type React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {WindowStage} from '../components/WindowStage';
import type {ZeladorCardId} from '../components/zelador/model';
import {colors, radii, shadow, weights} from '../theme/tokens';
import {anchorTime} from '../video/anchors';
import type {TimingScene} from '../video/timing';
import {MONO, SceneFrame} from './common';

/**
 * Cena 03 — para que serve cada opção.
 * A narração explica o motivo de cada recurso; a janela só mostra ONDE ele fica.
 * O cartão da direita traz a ideia em uma frase, sem repetir o texto da interface.
 */
type Insight = {
  element: string;
  card: ZeladorCardId | null;
  /** Rolagem lógica da janela (px no espaço 920×712) que deixa o cartão visível. */
  scroll: number;
  kicker: string;
  headline: string;
  detail: string;
  file?: string;
};

const INSIGHTS: Insight[] = [
  {
    element: 'insight-cleanup',
    card: 'cleanup',
    scroll: 220,
    kicker: 'Limpar o computador',
    headline: 'Cada turma começa do zero',
    detail: 'Nada da aula anterior fica na máquina. Só as pastas da sua lista são apagadas.',
    file: 'cleanup-folders.txt',
  },
  {
    element: 'insight-extensions',
    card: 'extensions',
    scroll: 400,
    kicker: 'Extensões do VS Code',
    headline: 'Editor sem IA',
    detail: 'Copilot e afins saem. Fica só o que você autorizou.',
    file: 'extensions.txt',
  },
  {
    element: 'insight-internet',
    card: 'internet',
    scroll: 520,
    kicker: 'Cortar internet',
    headline: 'Só os sites que você liberar',
    detail: 'Uma documentação, o localhost do WAMP. O resto fica bloqueado no navegador.',
    file: 'allowed-hosts.txt',
  },
  {
    element: 'insight-monitor',
    card: 'monitorProcesses',
    scroll: 1270,
    kicker: 'Monitoramento',
    headline: 'Registro, não bloqueio',
    detail: 'Por padrão, pendrive conectado ou IA local aberta vira uma linha no relatório, com data e hora.',
    file: 'monitored-processes.txt',
  },
  {
    element: 'insight-wamp',
    card: 'wamp',
    scroll: 560,
    kicker: 'Prova de lógica?',
    headline: 'Ligue só o necessário',
    detail: 'Sem WAMP e sem banco: desligue, e os campos ligados a eles ficam inativos.',
  },
  {
    element: 'insight-saved',
    card: null,
    scroll: 0,
    kicker: 'Configuração',
    headline: 'Salvo na hora',
    detail: 'Cada mudança vai para o settings.json do pendrive e continua lá quando você abrir o Zelador de novo.',
    file: 'settings.json',
  },
];

const WINDOW_SCALE = 1.06;

export const Scene03: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const times = INSIGHTS.map((insight) => anchorTime(3, insight.element));
  const seconds = frame / fps;

  // Índice do insight ativo (−1 antes da primeira frase de insight).
  let active = -1;
  times.forEach((time, index) => {
    if (seconds >= time - 0.25) active = index;
  });

  // Rolagem: transição de 0,5 s antes de cada frase.
  const inputs: number[] = [0];
  const outputs: number[] = [0];
  INSIGHTS.forEach((insight, index) => {
    const at = times[index] * fps;
    const from = Math.max(inputs[inputs.length - 1] + 1, at - 0.55 * fps);
    inputs.push(from, Math.max(from + 1, at));
    outputs.push(outputs[outputs.length - 1], insight.scroll);
  });
  const scroll = interpolate(frame, inputs, outputs, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  // Na última ideia ("ligue só o necessário") o WAMP e o banco desligam na tela.
  const wampAt = times[INSIGHTS.findIndex((insight) => insight.element === 'insight-wamp')];
  const wampOff = seconds >= wampAt + 0.9;
  // Na ideia do corte de internet, o interruptor liga (ele vem desligado por padrão).
  const internetOn = seconds >= times[2] + 0.7;

  const current = active >= 0 ? INSIGHTS[active] : null;
  const enter = active >= 0 ? spring({frame: frame - Math.round((times[active] - 0.25) * fps), fps, config: {damping: 200}}) : 0;

  return (
    <SceneFrame number={scene.number} title={scene.title} titleWidth={300}>
      <WindowStage
        scale={WINDOW_SCALE}
        left={70}
        top={150}
        scroll={scroll}
        highlight={current?.card ?? null}
        switches={{blockInternet: internetOn, ...(wampOff ? {startWamp: false, importDb: false} : {})}}
      />

      <div style={{position: 'absolute', left: 1100, top: 230, width: 740}}>
        {current ? (
          <div
            key={current.element}
            style={{
              background: colors.paper,
              border: `1px solid ${colors.line}`,
              borderLeft: `6px solid ${colors.green}`,
              borderRadius: radii.card,
              boxShadow: shadow.window,
              padding: '38px 42px 40px',
              opacity: enter,
              transform: `translateY(${(1 - enter) * 24}px)`,
            }}
          >
            <div style={{fontSize: 18, letterSpacing: 1.6, fontWeight: weights.bold, color: colors.green, textTransform: 'uppercase'}}>
              {current.kicker}
            </div>
            <div style={{fontSize: 52, fontWeight: weights.semiBold, color: colors.pine, lineHeight: 1.1, marginTop: 14}}>
              {current.headline}
            </div>
            <div style={{fontSize: 27, color: colors.ink, lineHeight: 1.45, marginTop: 22}}>{current.detail}</div>
            {current.file ? (
              <div
                style={{
                  marginTop: 26,
                  display: 'inline-block',
                  fontFamily: MONO,
                  fontSize: 19,
                  color: colors.muted,
                  background: colors.putty,
                  border: `1px solid ${colors.line}`,
                  borderRadius: radii.control,
                  padding: '6px 12px',
                }}
              >
                config/{current.file}
              </div>
            ) : null}
          </div>
        ) : (
          <div style={{opacity: interpolate(frame, [0.2 * fps, 0.8 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
            <div style={{fontSize: 56, fontWeight: weights.semiBold, color: colors.pine, lineHeight: 1.12}}>
              Para que serve cada opção
            </div>
            <div style={{fontSize: 27, color: colors.muted, marginTop: 20, lineHeight: 1.45}}>
              Ligue o que resolve um problema da sua prova. O resto fica desligado.
            </div>
          </div>
        )}

        <div style={{display: 'flex', gap: 10, marginTop: 34}}>
          {INSIGHTS.map((insight, index) => (
            <div
              key={insight.element}
              style={{
                height: 6,
                flex: 1,
                borderRadius: 3,
                background: index <= active ? colors.green : colors.line,
              }}
            />
          ))}
        </div>
      </div>
    </SceneFrame>
  );
};
