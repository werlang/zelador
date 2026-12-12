import {Audio} from '@remotion/media';
import {AbsoluteFill, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {chapters, end, speed} from '../../script/guia.json';
import {poster as p} from '../theme/tokens';
import {PresentationScenes, Voice} from './Presentation';
import {reveal} from './Artwork';
import {FPS} from './timing';

const frames = (seconds: number) => Math.round(seconds * FPS);
export const guideFrames = frames(end);
const [, usb, , , , , demo] = chapters;

type Beat = {
  at: number;
  title: string;
  label: string;
  rows: string[];
  off?: boolean;
};

// Os tempos são relativos à fala original de cada capítulo, antes de aplicar o ritmo.
const examples: Record<string, Beat[]> = {
  'guia-1': [
    {
      at: 0,
      title: 'Troca de\nturma',
      label: 'Limpar o computador',
      rows: ['cleanup-folders.txt', 'Apaga o conteúdo das pastas listadas'],
    },
    {
      at: 5.6,
      title: 'Revise antes\nde apagar.',
      label: 'Limpar o computador',
      rows: ['Bancos dos projetos', 'Conteúdo da lixeira'],
    },
    {
      at: 10.7,
      title: 'Ferramentas\npermitidas',
      label: 'Sincronizar extensões do VS Code',
      rows: ['extensions.txt', 'Na lista → instalar', 'Fora da lista → remover'],
    },
    {
      at: 17.3,
      title: 'Só ajustar\no editor?',
      label: 'Limpar o computador',
      rows: ['Sincronização ligada', 'Limpeza desligada'],
      off: true,
    },
  ],
  'guia-2': [
    {
      at: 0,
      title: 'Consulta\npermitida?',
      label: 'Cortar internet (whitelist)',
      rows: ['Exemplo de consulta', 'Manual do PHP'],
      off: true,
    },
    {
      at: 4.3,
      title: 'Libere o site.',
      label: 'Cortar internet (whitelist)',
      rows: ['allowed-hosts.txt', 'www.php.net'],
    },
    {
      at: 8.7,
      title: 'O que abre?',
      label: 'Cortar internet (whitelist)',
      rows: ['Navegador compatível', 'www.php.net', 'localhost'],
    },
    {
      at: 14.5,
      title: 'Qual é\no limite?',
      label: 'Cortar internet (whitelist)',
      rows: ['Usuário atual do Windows', 'Depende do proxy ou', 'das políticas do navegador'],
    },
  ],
  'guia-3': [
    {
      at: 0,
      title: 'Arquivos\ndo Mac',
      label: 'Remover metadados do macOS',
      rows: ['Na pasta da prova', '.DS_Store  →  remover', 'index.php  →  manter'],
    },
    {at: 5.8, title: 'Prova\nde PHP', label: 'Iniciar o WAMP', rows: ['MySQL em execução']},
    {
      at: 9.6,
      title: 'Banco\nde dados',
      label: 'Importar o banco da prova',
      rows: ['Arquivo .sql', 'prova.sql  →  MySQL'],
    },
    {
      at: 12,
      title: 'Prova\nde lógica',
      label: 'Iniciar o WAMP',
      rows: ['Sem banco de dados', 'Importação desligada'],
      off: true,
    },
    {
      at: 15.5,
      title: 'Do pendrive\npara o PC',
      label: 'Copiar a prova para a pasta do aluno',
      rows: ['Origem no pendrive', 'E:\\prova', 'Destino no computador', 'C:\\wamp64\\www\\prova'],
    },
    {
      at: 20.8,
      title: 'Editor\npronto',
      label: 'Abrir o projeto no VS Code',
      rows: ['Requer a cópia da prova', 'prova  /  index.php'],
    },
  ],
  'guia-4': [
    {
      at: 0,
      title: 'Registrar\no uso',
      label: 'Monitorar processos',
      rows: ['monitored-processes.txt', '08:12   Ollama abriu', '08:14   Ollama fechou'],
    },
    {
      at: 7.1,
      title: 'Fechamento\nopcional',
      label: 'Encerrar processos monitorados durante a sessão',
      rows: ['Requer o monitor ativo', 'Tentativa registrada'],
    },
    {
      at: 12.8,
      title: 'Outros\npendrives',
      label: 'Registrar dispositivos externos',
      rows: ['USB do aluno  →  registrar', 'USB da prova  →  ignorar'],
    },
    {
      at: 18.3,
      title: 'Guardar a\nentrega',
      label: 'Copiar o projeto de volta',
      rows: ['Pasta de resultados', 'E:\\resultados'],
    },
    {
      at: 23.7,
      title: 'Ordem de\nexecução',
      label: 'Copiar o projeto de volta',
      rows: ['1    Salvar no pendrive', '2    Limpar, se ativado'],
    },
  ],
};

/** Um controle ampliado e um exemplo por vez. */
const Option = ({beat, time, wasOn}: {beat: Beat; time: number; wasOn: boolean}) => {
  const t = (time - beat.at) / speed;
  const on = beat.off ? 0 : wasOn ? 1 : reveal(t - 0.22, 0.35);
  return (
    <AbsoluteFill style={{flexDirection: 'row', alignItems: 'center', padding: '0 105px 80px', gap: 55}}>
      <div style={{width: 775}}>
        <div
          style={{
            fontSize: 121,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: -7,
            whiteSpace: 'pre',
            transform: `translateY(${30 * (1 - reveal(t))}px)`,
          }}
        >
          {beat.title}
        </div>
        <div style={{marginTop: 45, width: 125, height: 12, background: p.teal}} />
      </div>
      <div
        style={{
          width: 875,
          background: p.ink,
          borderRadius: 32,
          overflow: 'hidden',
          border: `5px solid ${p.ink}`,
          boxShadow: `14px 16px 0 ${p.teal}`,
        }}
      >
        <div style={{background: p.cream, padding: '42px 40px', display: 'flex', alignItems: 'center', gap: 22}}>
          <div style={{flex: 1, fontWeight: 600, fontSize: 44, letterSpacing: -1.5, lineHeight: 1.13}}>
            {beat.label}
          </div>
          <div style={{width: 123, height: 66, borderRadius: 40, background: on > 0.5 ? p.teal : p.shade}}>
            <div
              style={{
                width: 50,
                height: 50,
                borderRadius: 50,
                background: p.ink,
                transform: `translate(${8 + 57 * on}px,8px)`,
              }}
            />
          </div>
        </div>
        <div style={{padding: '36px 42px 46px'}}>
          {beat.rows.map((row, i) => (
            <div
              key={row}
              style={{
                color: i === 0 ? p.mint : p.cream,
                fontSize: i === 0 ? 36 : 44,
                lineHeight: 1.6,
                fontWeight: 500,
                letterSpacing: -1,
                opacity: reveal(t - 0.12 - i * 0.29, 0.32),
              }}
            >
              {row}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SetupDrive = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill
      style={{background: p.ink, color: p.cream, justifyContent: 'center', paddingLeft: 105, paddingBottom: 65}}
    >
      <div style={{fontWeight: 700, fontSize: 125, letterSpacing: -7, lineHeight: 1}}>
        Monte o<br />
        pendrive.
      </div>
      <div style={{marginTop: 38, color: p.lime, fontSize: 38}}>github.com/werlang/zelador/releases</div>
      <div
        style={{
          position: 'absolute',
          left: 920,
          top: 240,
          width: 780,
          padding: 55,
          background: p.cream,
          borderRadius: 28,
          color: p.ink,
        }}
      >
        <div style={{fontSize: 32, fontWeight: 700, letterSpacing: 3}}>PENDRIVE (E:)</div>
        {['Zelador', 'Zelador.exe', 'prova', 'index.php', 'prova.sql'].map((label, i) => {
          const folder = i === 0 || i === 2;
          const active = t > 15.6 && i === 1;
          return (
            <div
              key={label}
              style={{
                display: 'flex',
                gap: 28,
                alignItems: 'center',
                height: 88,
                paddingLeft: folder ? 10 : 88,
                opacity: reveal(t - [0.3, 3.8, 6.6, 8, 11.9][i]),
                fontSize: 45,
                fontWeight: folder ? 700 : 500,
                background: active ? p.lime : undefined,
              }}
            >
              <svg
                width="62"
                height="55"
                viewBox="0 0 64 56"
                stroke={p.ink}
                strokeWidth="4"
                strokeLinejoin="round"
              >
                {folder ? (
                  <path fill={p.mint} d="M3 6H25L33 14H60V50H3Z" />
                ) : (
                  <path fill={p.cream} d="M12 3H39L52 16V53H12ZM22 26h20m-20 10h20" />
                )}
              </svg>
              {label}
            </div>
          );
        })}
      </div>
      <Sequence from={12}>
        <Voice cut={{scene: 2, at: 0, trim: 0, length: 18.88}} />
      </Sequence>
    </AbsoluteFill>
  );
};

const Settings = ({chapter}: {chapter: (typeof chapters)[number]}) => {
  const t = (useCurrentFrame() / FPS - 0.35) * speed;
  const {voice, cues, lines} = chapter;
  if (!voice || !cues || !lines) return null;
  const beats = examples[voice];
  const beat = beats.filter((b) => b.at <= t).at(-1) ?? beats[0];
  const previous = beats[beats.indexOf(beat) - 1];
  const line = lines[cues.filter((start) => start <= t).length - 1];
  return (
    <AbsoluteFill style={{background: p.cream, color: p.ink}}>
      <Sequence from={frames(0.35)}>
        <Audio src={staticFile('voice/' + voice + '-mix.wav')} volume={0.62} />
      </Sequence>
      <Option beat={beat} time={t} wasOn={previous?.label === beat.label && !previous.off} />
      <div style={{position: 'absolute', bottom: 66, width: '100%', textAlign: 'center'}}>
        {line && (
          <div
            style={{
              display: 'inline-block',
              background: p.ink,
              color: p.cream,
              padding: '10px 25px',
              borderRadius: 12,
              maxWidth: 1510,
              textWrap: 'balance',
              fontSize: 39,
              fontWeight: 500,
              lineHeight: 1.32,
            }}
          >
            {line}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/** O índice, as marcações do MP4 e o cabeçalho usam o mesmo roteiro. */
export const Guide = () => {
  const frame = useCurrentFrame();
  const current = chapters.filter((c) => frames(c.start) <= frame).length - 1;
  const chapter = chapters[current];
  const start = frames(chapter.start);
  const stop = frames(chapters[current + 1]?.start ?? end);
  const dark = current === 1;
  const music = staticFile('music/zelador-music-mix.wav');
  return (
    <AbsoluteFill style={{fontFamily: 'Inter'}}>
      <PresentationScenes extraSeconds={demo.start - usb.start} />
      <Sequence from={frames(usb.start)} durationInFrames={frames(chapters[2].start - usb.start)} name={usb.title}>
        <SetupDrive />
      </Sequence>
      {chapters.map(
        (c, i) =>
          c.voice && (
            <Sequence
              key={c.voice}
              name={c.title}
              from={frames(c.start)}
              durationInFrames={frames(chapters[i + 1].start - c.start)}
            >
              <Settings chapter={c} />
            </Sequence>
          ),
      )}
      <Audio src={music} volume={(f) => 0.6 * reveal(155 - f / FPS, 3)} />
      <Sequence from={frames(152)}>
        <Audio src={music} volume={(f) => 0.6 * reveal((guideFrames - frames(152) - f) / FPS, 2)} />
      </Sequence>
      <div
        style={{
          position: 'absolute',
          top: 52,
          right: 100,
          fontWeight: 600,
          fontSize: 30,
          color: p.ink,
          background: p.mint,
          padding: '10px 25px',
          borderRadius: 50,
        }}
      >
        {String(current + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}　{chapter.title}
      </div>
      {current >= 1 && current <= 5 && (
        <div
          style={{
            position: 'absolute',
            top: 64,
            left: 100,
            fontSize: 30,
            fontWeight: 600,
            color: dark ? p.cream : p.ink,
          }}
        >
          Zelador
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          height: 10,
          width: `${(100 * (frame - start)) / (stop - start)}%`,
          background: p.teal,
        }}
      />
    </AbsoluteFill>
  );
};
