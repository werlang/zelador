import {interpolate, Easing, useCurrentFrame} from 'remotion';
import {poster as p} from '../theme/tokens';

/** Entrada em segundos, relativa ao corte atual. */
export const reveal = (time: number, length = 0.48) =>
  interpolate(time, [0, length], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

const outline = {stroke: p.ink, strokeWidth: 6, strokeLinejoin: 'round'} as const;

/** Computador em perspectiva com teclado e tela independente. */
const Desktop = ({ready}: {ready: boolean}) => (
  <g {...outline}>
    <path fill={p.teal} d="M20 228l86-24 176 52-76 30z" />
    <path fill={p.shade} d="M108 161v53l-37 12 78 21 34-11-23-7v-55z" />
    <g transform="translate(14 0) skewY(14)">
      <path fill={p.shade} d="M4 12L38-6H265V154L233 175H4Z" />
      <path d="M233 17l32-23M246 42v34m9-40v34" fill="none" />
      <rect y="10" width="234" height="169" rx="12" fill={p.cream} />
      <rect x="14" y="24" width="206" height="127" rx="6" fill={ready ? p.lime : p.ink} />
      <circle cx="207" cy="165" r="5" stroke="none" fill={p.teal} />
      {ready ? (
        <path d="M78 87l28 28 52-58" fill="none" strokeWidth="15" />
      ) : (
        <path d="M72 66l24 22-24 20m38 0h43" fill="none" stroke={p.mint} strokeWidth="11" />
      )}
    </g>
    <g transform="translate(18 251) matrix(1 .25 -.85 .5 0 0)">
      <rect width="176" height="58" rx="5" fill={p.shade} />
      <rect y="-9" width="176" height="58" rx="5" fill={p.cream} />
      <path d="M14 6H165M14 19H165M14 32H165" strokeDasharray="10 5" />
    </g>
  </g>
);

/** A última passagem retoma o laboratório da abertura. */
export const Lab = ({done = false, next = false}: {done?: boolean; next?: boolean}) => {
  const time = useCurrentFrame() / 30;
  return (
    <svg viewBox="0 0 940 800" width="965" style={{overflow: 'visible'}}>
      {Array.from({length: 9}, (_, i) => {
        const row = Math.floor(i / 3);
        const rise = reveal(time - i * 0.095);
        const ready = done ? time > i * 0.17 : next && i === 0;
        return (
          <g
            key={i}
            opacity={rise}
            transform={`translate(${205 + (i % 3) * 255 - row * 85} ${10 + row * 208 + (i % 3) * 63 + 90 * (1 - rise)}) scale(.78)`}
          >
            <Desktop ready={ready} />
          </g>
        );
      })}
    </svg>
  );
};

/** Pendrive com conector, contatos e carcaça em camadas. */
export const Drive = () => {
  const time = useCurrentFrame() / 30;
  return (
    <svg viewBox="0 0 840 760" width="850" {...outline}>
      <g
        transform={`translate(420 ${375 + 16 * Math.sin(time * 2)}) rotate(${-28 + 3 * Math.sin(time)}) translate(-375 -135)`}
      >
        <path fill={p.shade} d="M455 46H745V241H455Z" />
        <path fill={p.cream} d="M455 46H745V197H455Z" />
        <path d="M640 84h61v24h-61zm0 51h61v24h-61z" fill={p.ink} />
        <rect width="536" height="244" y="49" rx="72" fill={p.teal} />
        <rect width="536" height="244" rx="72" fill={p.mint} />
        <circle cx="76" cy="122" r="31" fill={p.ink} />
        <text x="150" y="154" fill={p.ink} stroke="none" fontWeight="700" fontSize="90" letterSpacing="-5">
          Zelador
        </text>
        <path d="M450 262h42" stroke={p.lime} strokeWidth="10" />
      </g>
      <path d="M152 70v138m-69-69h138M673 549v104m-52-52h104" strokeWidth="13" stroke={p.lime} />
    </svg>
  );
};

/** A segunda pasta entra só quando a narração explica a colisão de nomes. */
export const Deliveries = () => {
  const t = useCurrentFrame() / 30;
  return (
    <svg width="900" viewBox="0 0 900 760" {...outline}>
      {['prova', 'prova2'].map((name, i) => {
        const open = reveal(t - i * 5.7, 0.7);
        return (
          <g key={name} opacity={open} transform={`translate(${42 + i * 225} ${88 + i * 267 + 120 * (1 - open)})`}>
            <path fill={p.teal} d="M0 342V0H178L216 43H546V342Z" />
            <g transform={`translate(45 ${136 - 125 * reveal(t - 1 - i * 5.7)})`}>
              <rect width="452" height="225" rx="12" fill={p.cream} />
              <text x="26" y="62" fill={p.ink} stroke="none" fontSize="32" fontWeight="600">
                index.php
              </text>
              <text
                x="248"
                y="62"
                fill={p.ink}
                stroke="none"
                fontSize="32"
                fontWeight="600"
                opacity={reveal(t - 2.7)}
              >
                log.jsonl
              </text>
            </g>
            <path fill={i ? p.lime : p.mint} d="M0 342L32 101H583L546 342Z" />
            <text x="67" y="242" stroke="none" fontSize="72" fontWeight="700" fill={p.ink}>
              {name}
            </text>
            <path d="M414 216l24 24 45-52" strokeWidth="14" fill="none" />
          </g>
        );
      })}
    </svg>
  );
};
