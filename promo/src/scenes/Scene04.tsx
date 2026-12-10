import type React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {anchorTime} from '../video/anchors';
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
  const {fps} = useVideoConfig();
  const anchors = [
    anchorTime(4, 'cleanup-folders') * fps,
    anchorTime(4, 'extensions') * fps,
    anchorTime(4, 'monitored-processes') * fps,
    anchorTime(4, 'allowed-hosts') * fps,
  ];
  const active = frame >= anchors[3] ? 3 : frame >= anchors[2] ? 2 : frame >= anchors[1] ? 1 : frame >= anchors[0] ? 0 : -1;
  const positions = [
    {left: 80, top: 290},
    {left: 1040, top: 290},
    {left: 80, top: 540},
    {left: 1040, top: 540},
  ];

  return (
    <SceneFrame number={scene.number} title={scene.title}>
      {FILES.map((file, index) => (
        <FileCard
          key={file.name}
          name={file.name}
          lines={file.lines}
          active={active === index}
          titleSize={21}
          lineSize={17}
          style={{position: 'absolute', width: 800, height: 230, ...positions[index]}}
        />
      ))}
    </SceneFrame>
  );
};
