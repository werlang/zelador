import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';

const {chapters, end, speed} = JSON.parse(readFileSync('script/guia.json', 'utf8'));
const final = 'out/zelador-guia.mp4';
const raw = 'out/guia-raw.mp4';
const metadata = 'out/guia.ffmeta';
const seconds = (file) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
const ffmpeg = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], {stdio: 'inherit'});
mkdirSync('out', {recursive: true});

// As falas originais ficam intactas. Acelerar sem alterar a altura da voz.
const blocks = chapters.map(({title, start, voice, lines, cues}, i) => {
  const stop = chapters[i + 1]?.start ?? end;
  if (stop - start < 10 || (i === 0 && start !== 0)) throw Error(title);
  if (voice) {
    const wav = 'public/voice/' + voice + '-mix.wav';
    ffmpeg(['-i', 'public/voice/' + voice + '.wav', '-af', 'atempo=' + speed, wav]);
    const duration = seconds(wav);
    if (duration + 0.35 > stop - start || cues.length !== lines.length || cues.at(-1) / speed >= duration)
      throw Error('Revise os tempos de ' + title);
  }
  return [
    '[CHAPTER]',
    'TIMEBASE=1/1000',
    'START=' + Math.round(start * 1000),
    'END=' + Math.round(stop * 1000),
    'title=' + title,
  ].join('\n');
});
writeFileSync(metadata, [';FFMETADATA1', ...blocks, ''].join('\n'));
const pad = (n) => String(Math.floor(n)).padStart(2, '0');
writeFileSync(
  'out/zelador-capitulos.txt',
  chapters.map(({start, title}) => pad(start / 60) + ':' + pad(start % 60) + ' ' + title + '\n').join(''),
);
if (process.argv.includes('--prepare')) process.exit(0);
execFileSync('node_modules/.bin/remotion', ['render', 'Guia', raw, '--crf=16'], {stdio: 'inherit'});
ffmpeg([
  '-i',
  raw,
  '-i',
  metadata,
  '-map',
  '0:v',
  '-map',
  '0:a',
  '-map_chapters',
  '1',
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  final,
]);
const result = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_chapters', '-of', 'json', final]));
if (
  Math.abs(seconds(final) - end) > 0.1 ||
  result.chapters.length !== chapters.length ||
  result.chapters.some(
    (c, i) => c.tags.title !== chapters[i].title || Math.abs(c.start_time - chapters[i].start) > 0.01,
  )
)
  throw Error('Capítulos ou duração divergentes');
