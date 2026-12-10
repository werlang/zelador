import type React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {colors, typography, weights} from '../theme/tokens';
import type {TimingScene} from '../video/timing';
import {FileCard, SceneFrame} from './common';

const FILES = [
  {
    name: 'config/cleanup-folders.txt',
    lines: [
      '# Pastas limpas quando a limpeza está ligada.',
      'C:\\wamp64\\www',
      '%USER_PROFILE_ROOT%\\Downloads',
      '%USER_PROFILE_ROOT%\\Documents',
      '%USER_PROFILE_ROOT%\\Desktop',
      'profile:C:\\Users\\aluno',
    ],
  },
  {
    name: 'config/extensions.txt',
    lines: [
      '# VS Code Required Extensions',
      'cweijan.vscode-database-client2',
      'cweijan.vscode-mysql-client2',
      'ritwickdey.liveserver',
    ],
  },
  {
    name: 'config/monitored-processes.txt',
    lines: [
      '# Um nome de processo por linha (sem .exe).',
      'ollama',
      'ollama app',
      'LM Studio',
      'llama-server',
    ],
  },
  {
    name: 'config/allowed-hosts.txt',
    lines: [
      '# O localhost do WAMP é sempre liberado.',
      '# exemplo.com',
      '# sub.exemplo.br',
      '# https://www.exemplo.com/pagina',
    ],
  },
];

export const Scene04: React.FC<{scene: TimingScene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const active = Math.min(3, Math.floor((frame / durationInFrames) * 4));
  const positions = [
    {left: 80, top: 188},
    {left: 980, top: 188},
    {left: 80, top: 520},
    {left: 980, top: 520},
  ];

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      {FILES.map((file, index) => (
        <FileCard
          key={file.name}
          name={file.name}
          lines={file.lines}
          active={active === index}
          style={{
            position: 'absolute',
            width: 760,
            height: 300,
            ...positions[index],
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 850,
          fontSize: typography.cardHint,
          color: colors.muted,
          fontWeight: weights.regular,
        }}
      >
        Linhas com # são comentários; o Zelador lê os quatro arquivos de config/.
      </div>
    </SceneFrame>
  );
};
