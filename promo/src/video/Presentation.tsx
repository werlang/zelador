import {Audio} from '@remotion/media';
import {AbsoluteFill, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ConfirmationDialog} from '../components/ConfirmationDialog';
import {ZeladorWindow} from '../components/zelador/ZeladorWindow';
import {poster as p} from '../theme/tokens';
import {Lab, Drive, Deliveries, reveal} from './Artwork';
import {timing, FPS} from './timing';

const frames = (seconds: number) => Math.round(seconds * FPS);
// Cortes nos silêncios dos WAVs Sulafat. Tempos locais, sem o padding do tutorial.
const cuts = [
  {scene: 1, at: 0.4, trim: 0, length: 14.56},
  {scene: 4, at: 15.4, trim: 0, length: 26.87},
  {scene: 5, at: 42.7, trim: 0, length: 7.3},
  {scene: 6, at: 50.2, trim: 0, length: 5.55},
  {scene: 6, at: 55.8, trim: 10.4, length: 13.64},
  {scene: 7, at: 70, trim: 8.83, length: 7.11},
];
export const presentationFrames = frames(78.5);

// Frases longas subdivididas pelas pausas medidas no áudio original.
const subtitles: Record<number, [number, number, string][]> = {
  1: [
    [0, 3.2, 'Preparar o laboratório para uma prova é sempre igual.'],
    [3.2, 5.9, 'Limpar as máquinas, copiar a prova,'],
    [5.9, 8.7, 'subir o banco e, no fim, recolher tudo.'],
  ],
  4: [
    [0, 2.7, 'No laboratório, conecte o pendrive,'],
    [2.7, 5.9, 'abra o Zelador e clique em Preparar sessão.'],
    [16.74, 20.4, 'E o VS Code abre direto na pasta da prova,'],
    [20.4, 22.1, 'com o monitor já rodando.'],
    [22.5, 24.45, 'Quando o terminal fecha sozinho,'],
    [24.45, 26.87, 'ejete o pendrive e vá para a próxima máquina.'],
  ],
  6: [
    [0, 3.25, 'No fim, abra o Zelador no computador do aluno'],
    [3.25, 5.4, 'e escolha Encerrar sessão.'],
    [10.65, 13.1, 'O projeto do aluno vai para o seu pendrive,'],
    [13.1, 15, 'com o relatório do monitor.'],
    [15, 16.6, 'Se a pasta já existir,'],
    [16.6, 19.6, 'ele cria outra, numerada, sem misturar entregas.'],
  ],
  7: [
    [8.83, 14.95, 'Baixe o Zelador em github.com/werlang/zelador.'],
    [14.95, 16, 'Boa prova!'],
  ],
};

/** Legendas seguem os mesmos pontos de corte que a voz. */
export const Voice = ({cut}: {cut: (typeof cuts)[number]}) => {
  const scene = timing.scenes[cut.scene - 1];
  const now = useCurrentFrame() / FPS + cut.trim + scene.start + scene.leadPaddingSeconds;
  const seconds = useCurrentFrame() / FPS + cut.trim;
  const line =
    subtitles[cut.scene]?.find(([start, end]) => seconds >= start && seconds < end)?.[2] ??
    scene.sentences.find((s) => now >= s.start && now < s.end)?.text;
  return (
    <>
      <Audio src={staticFile(scene.audioFile)} trimBefore={frames(cut.trim)} volume={0.62} />
      {line && (
        <div style={{position: 'absolute', bottom: 54, width: '100%', textAlign: 'center'}}>
          <div
            style={{
              display: 'inline-block',
              maxWidth: 1510,
              background: p.ink,
              color: p.cream,
              fontSize: 40,
              fontWeight: 500,
              lineHeight: 1.34,
              padding: '9px 26px',
              borderRadius: 12,
            }}
          >
            {line}
          </div>
        </div>
      )}
    </>
  );
};

/** Amplia o botão de ação mantendo a janela inteira como contexto inicial. */
const App = ({finish = false}: {finish?: boolean}) => {
  const t = useCurrentFrame() / FPS;
  const zoom = reveal(t - 2.5, 1.2);
  return (
    <div
      style={{
        width: 920,
        height: 712,
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 14,
        boxShadow: `12px 14px 0 ${p.ink}`,
        border: `4px solid ${p.ink}`,
      }}
    >
      <div style={{transformOrigin: 'bottom right', transform: `scale(${1 + zoom * 0.95})`}}>
        <ZeladorWindow
          version="v0.3.4"
          mode={finish ? 'finish' : 'setup'}
          impactSummary={finish ? 'O encerramento inclui cópia de volta e limpeza.' : undefined}
        />
      </div>
      <div style={{position: 'absolute', inset: '0 0 100px', background: p.ink, opacity: zoom * 0.6}} />
      <svg
        width="72"
        height="86"
        viewBox="0 0 72 86"
        style={{
          position: 'absolute',
          bottom: -9,
          right: 110 + 330 * (1 - reveal(t - 3.5, 0.8)),
          opacity: reveal(t - 3.4),
          transform: `scale(${1 - 0.22 * Math.sin(Math.PI * reveal(t - 4.6))})`,
        }}
      >
        <path d="M6 5l58 40-28 3-15 24Z" fill={p.lime} stroke={p.ink} strokeWidth="5" />
      </svg>
    </div>
  );
};

const Review = () => (
  <div style={{transform: 'scale(1.55)'}}>
    <ConfirmationDialog
      mode="setup"
      items={[
        {
          severity: 'warning',
          text: 'Confira as pastas em cleanup-folders.txt e os bancos dos projetos antes da limpeza.',
        },
        {severity: 'info', text: 'O WAMP será iniciado e o console aguarda o MySQL.'},
        {severity: 'info', text: 'O único .sql encontrado será importado.'},
        {severity: 'info', text: 'O VS Code será aberto na pasta da prova.'},
      ]}
    />
  </div>
);

/** Entradas escalonadas representam uma execução de exemplo. */
const Readout = ({monitor = false}: {monitor?: boolean}) => {
  const t = useCurrentFrame() / FPS;
  const rows = monitor
    ? ([
        [0, '08:00:00', 'Sessão iniciada'],
        [1.8, '08:12:07', 'Ollama detectado'],
        [4.2, '08:35:24', 'Pendrive conectado'],
      ] as const)
    : ([
        [0, '01', 'Limpeza'],
        [2, '02', 'WAMP + MySQL'],
        [4, '03', 'Importação do SQL'],
        [5.9, '04', 'Cópia do projeto'],
        [7.8, '05', 'VS Code + monitor'],
      ] as const);
  return (
    <div
      style={{
        width: 865,
        background: p.ink,
        color: p.cream,
        borderRadius: 28,
        padding: '44px 50px',
        boxShadow: `13px 15px 0 ${p.teal}`,
      }}
    >
      <div style={{fontSize: 26, letterSpacing: 4, color: p.mint, marginBottom: 26}}>
        {monitor ? 'REGISTRO DE EXEMPLO' : 'PROVA DE PHP'}
      </div>
      {rows.map(([start, id, label]) => {
        const entry = reveal(t - start);
        return (
          <div
            key={id}
            style={{
              borderTop: `2px solid ${p.teal}`,
              display: 'flex',
              alignItems: 'center',
              height: 108,
              opacity: 0.35 + 0.65 * entry,
              transform: `translateX(${16 * (1 - entry)}px)`,
            }}
          >
            <span
              style={{fontSize: 32, color: p.mint, width: monitor ? 205 : 88, fontVariantNumeric: 'tabular-nums'}}
            >
              {id}
            </span>
            <span style={{fontSize: monitor ? 42 : 49, fontWeight: 600, letterSpacing: -1.5}}>{label}</span>
            <svg width="60" height="60" style={{marginLeft: 'auto', transform: `scale(${entry})`}}>
              <circle cx="30" cy="30" r="29" fill={p.lime} />
              <path d="M14 30l11 11 21-23" stroke={p.ink} strokeWidth="6" fill="none" />
            </svg>
          </div>
        );
      })}
    </div>
  );
};

const Editor = () => {
  const t = useCurrentFrame() / FPS;
  const code = ['<?php', '', '// Prova prática', 'function calcular($itens) {', '    // Seu código aqui', '}'];
  return (
    <div
      style={{
        background: p.ink,
        borderRadius: 24,
        width: 890,
        overflow: 'hidden',
        boxShadow: `14px 14px 0 ${p.teal}`,
      }}
    >
      <div style={{padding: '26px 42px', fontSize: 33, background: p.mint, fontWeight: 600}}>
        prova　/　index.php
      </div>
      <div
        style={{padding: 42, fontSize: 41, lineHeight: 1.65, fontFamily: 'Menlo, monospace', whiteSpace: 'pre'}}
      >
        {code.map((text, i) => (
          <div key={i} style={{color: text.includes('//') ? p.mint : p.cream, opacity: reveal(t - 0.12 * i)}}>
            <span style={{color: p.shade}}>{i + 1}　</span>
            {text}
            {i === 4 && Math.floor(t * 2) % 2 === 0 ? '▏' : ''}
          </div>
        ))}
      </div>
    </div>
  );
};

const shots = [
  {at: 0, tag: 'Laboratório', title: 'Dia de\nprova.', art: <Lab />, dark: true},
  {at: 9.1, tag: 'Windows 10 e 11', title: 'Zelador', sub: 'Direto do pendrive.', art: <Drive />, dark: true},
  {at: 15.2, tag: 'Antes da prova', title: 'Preparar\nsessão', art: <App />},
  {at: 21.55, tag: 'Antes da prova', title: 'Revise e\nconfirme.', art: <Review />},
  {
    at: 24,
    tag: 'Antes da prova',
    title: 'Ambiente\nde prova',
    sub: 'Você escolhe o que ativar.',
    art: <Readout />,
  },
  {at: 33.45, tag: 'VS Code', title: 'Projeto\naberto.', sub: 'Monitor em execução.', art: <Editor />},
  {at: 37.8, tag: 'Laboratório', title: 'Próxima\nmáquina.', art: <Lab next />, dark: true},
  {
    at: 42.5,
    tag: 'Durante a prova',
    title: 'Monitor\nde eventos',
    sub: 'Registro em segundo plano.',
    art: <Readout monitor />,
  },
  {at: 50, tag: 'Depois da prova', title: 'Encerrar\nsessão', art: <App finish />},
  {
    at: 55.8,
    tag: 'No pendrive',
    title: 'Entregas\nseparadas',
    sub: 'Projeto e relatório juntos.',
    art: <Deliveries />,
  },
  {
    at: 65.4,
    tag: 'Laboratório',
    title: 'Tudo\npronto.',
    sub: 'Pode entrar a próxima turma.',
    art: <Lab done />,
    dark: true,
  },
  {
    at: 69.65,
    tag: 'Windows 10 e 11',
    title: 'Zelador',
    sub: 'github.com/werlang/zelador',
    art: <Drive />,
    dark: true,
  },
];

const Poster = ({shot, guide}: {shot: (typeof shots)[number]; guide: boolean}) => {
  const t = useCurrentFrame() / FPS;
  const entry = reveal(t);
  const action =
    shot.at === 0
      ? [
          [8.1, 'Recolher'],
          [6.3, 'Importar'],
          [5.05, 'Copiar'],
          [3.5, 'Limpar'],
        ].find(([at]) => t >= Number(at))
      : undefined;
  const accent = shot.dark ? p.lime : p.teal;
  return (
    <AbsoluteFill style={{background: shot.dark ? p.ink : p.cream, color: shot.dark ? p.cream : p.ink}}>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${shot.dark ? p.mint : p.ink} 1.6px,transparent 2px)`,
          backgroundSize: '36px 36px',
          opacity: 0.14,
          maskImage: 'linear-gradient(90deg,transparent 25%,black)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 64,
          left: 100,
          right: 100,
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 30,
          fontWeight: 600,
        }}
      >
        <span style={{letterSpacing: -1}}>Zelador</span>
        <span style={{fontSize: 23, letterSpacing: 4}}>{guide ? '' : 'PROVAS PRÁTICAS'}</span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 100,
          top: 122,
          width: 1720,
          height: 755,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div style={{width: 750, transform: `translateY(${44 * (1 - entry)}px)`}}>
          <div
            style={{
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              gap: 22,
            }}
          >
            <div style={{width: 78 * entry, height: 10, background: accent}} />
            {shot.tag}
          </div>
          <div
            style={{
              fontSize: shot.title === 'Zelador' ? 185 : 137,
              fontWeight: 700,
              lineHeight: 1.01,
              letterSpacing: '-.066em',
              whiteSpace: 'pre',
              marginTop: 32,
            }}
          >
            {shot.title}
          </div>
          {action && (
            <div
              style={{
                position: 'absolute',
                top: '108%',
                fontSize: 58,
                fontWeight: 600,
                color: p.lime,
                transform: `translateX(${32 * (1 - reveal(t - Number(action[0]), 0.25))}px)`,
              }}
            >
              {action[1]}
            </div>
          )}
          {shot.sub && (
            <div
              style={{
                marginTop: 35,
                fontWeight: 500,
                fontSize: 46,
                letterSpacing: -1.9,
                color: shot.dark ? p.lime : p.ink,
                opacity: reveal(t - 0.25),
              }}
            >
              {shot.sub}
            </div>
          )}
        </div>
        <div
          style={{
            width: 970,
            display: 'flex',
            justifyContent: 'center',
            transform: `translateX(${105 * (1 - entry)}px) scale(${0.96 + 0.04 * entry + 0.002 * t})`,
          }}
        >
          {shot.art}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** O guia insere seus capítulos entre a abertura e a demonstração. */
export const PresentationScenes = ({extraSeconds = 0}: {extraSeconds?: number}) => {
  const offset = (time: number) => frames(time + (time >= 15.2 ? extraSeconds : 0));
  return (
    <AbsoluteFill style={{fontFamily: 'Inter', background: p.ink}}>
      {shots.map((shot, i) => (
        <Sequence
          name={shot.title}
          key={shot.at}
          from={offset(shot.at)}
          durationInFrames={frames(shots[i + 1]?.at ?? 78.5) - frames(shot.at)}
        >
          <Poster shot={shot} guide={extraSeconds > 0} />
        </Sequence>
      ))}
      {cuts.map((cut) => (
        <Sequence key={cut.at} from={offset(cut.at)} durationInFrames={frames(cut.length)}>
          <Voice cut={cut} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export const Presentation = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <PresentationScenes />
      <Audio
        src={staticFile('music/zelador-music-mix.wav')}
        volume={(f) => 0.6 * reveal((presentationFrames - f) / FPS, 2)}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          height: 10,
          width: `${(100 * frame) / presentationFrames}%`,
          background: p.mint,
        }}
      />
    </AbsoluteFill>
  );
};
