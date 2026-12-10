import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const remotion = path.join(root, 'node_modules', '.bin', 'remotion');
const timingPath = path.join(root, 'out', 'timing.json');
const raw = path.join(root, 'out', 'render-raw.mp4');
const final = path.join(root, 'out', 'zelador-como-usar.mp4');
const chapters = path.join(root, 'out', 'chapters.txt');
const skipRender = process.argv.includes('--skip-render');

if (!existsSync(timingPath)) throw new Error('out/timing.json ausente; rode npm run voice antes.');
if (!existsSync(path.join(root, 'public', 'music', 'zelador-music.wav'))) {
  throw new Error('public/music/zelador-music.wav ausente; rode npm run music antes.');
}

const timing = JSON.parse(readFileSync(timingPath, 'utf8'));

console.log('Misturando voz + trilha (music/mix.py) ...');
execFileSync(path.join(root, '.venv', 'bin', 'python'), ['music/mix.py'], {cwd: root, stdio: 'inherit'});
mkdirSync(path.join(root, 'out', 'stills'), {recursive: true});

execFileSync(process.execPath, ['scripts/srt.mjs'], {cwd: root, stdio: 'inherit'});
execFileSync(process.execPath, ['scripts/chapters.mjs'], {cwd: root, stdio: 'inherit'});
execFileSync(process.execPath, ['scripts/anchors.mjs'], {cwd: root, stdio: 'inherit'});

console.log('Renderizando um still por cena ...');
for (const scene of timing.scenes) {
  if (skipRender) break;
  const frame = Math.floor((scene.start + scene.duration / 2) * timing.fps);
  const output = path.join(root, 'out', 'stills', `cena-${String(scene.number).padStart(2, '0')}.png`);
  execFileSync(
    remotion,
    ['still', 'Tutorial', output, `--frame=${frame}`, '--log=error'],
    {cwd: root, stdio: 'inherit'},
  );
  console.log(`  cena ${scene.number}: still no frame ${frame}`);
}

const anchors = JSON.parse(readFileSync(path.join(root, 'out', 'anchors.json'), 'utf8')).anchors;
for (const element of ['insight-extensions', 'insight-monitor', 'timeline-copy']) {
  const anchor = anchors.find((item) => item.element === element);
  if (!anchor) throw new Error(`âncora de still ausente: ${element}`);
  // 0,4 s depois da âncora: a transição e a legenda já estabilizaram.
  const frame = Math.floor((anchor.start + 0.4) * timing.fps);
  const output = path.join(root, 'out', 'stills', `anchor-${element}.png`);
  if (!skipRender) {
    execFileSync(remotion, ['still', 'Tutorial', output, `--frame=${frame}`, '--log=error'], {cwd: root, stdio: 'inherit'});
    console.log(`  âncora ${element}: still no frame ${frame}`);
  }
}

if (skipRender) {
  if (!existsSync(raw)) throw new Error('--skip-render pedido, mas out/render-raw.mp4 não existe.');
  console.log('Pulando stills/render; reutilizando out/render-raw.mp4.');
} else {
  console.log('Renderizando vídeo base (Remotion) ...');
  execFileSync(
    remotion,
    ['render', 'Tutorial', raw, '--codec=h264', '--audio-codec=aac', '--crf=18', '--concurrency=4', '--log=info'],
    {cwd: root, stdio: 'inherit'},
  );
}

console.log('Medindo loudness (passada 1) ...');
const measure = spawnSync(
  'ffmpeg',
  [
    '-hide_banner',
    '-nostats',
    '-i',
    raw,
    '-af',
    'loudnorm=I=-16:TP=-2.0:LRA=11:print_format=json',
    '-f',
    'null',
    '-',
  ],
  {cwd: root, encoding: 'utf8'},
);

const stderr = `${measure.stdout ?? ''}\n${measure.stderr ?? ''}`;
const jsonBlocks = [...stderr.matchAll(/\{[\s\S]*?\}/g)].map((match) => match[0]);
const loudnessBlock = jsonBlocks.reverse().find((block) => block.includes('input_i'));
if (!loudnessBlock) throw new Error(`não foi possível ler o loudnorm da passada 1\n${stderr.slice(-1000)}`);
const loudness = JSON.parse(loudnessBlock);

console.log('Aplicando loudnorm (passada 2) e capítulos ...');
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-hide_banner',
    '-i',
    raw,
    '-i',
    chapters,
    '-map',
    '0:v:0',
    '-map',
    '0:a:0',
    '-map_metadata',
    '1',
    '-map_chapters',
    '1',
    '-dn',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-af',
    `loudnorm=I=-16:TP=-2.0:LRA=11:measured_I=${loudness.input_i}:measured_TP=${loudness.input_tp}:measured_LRA=${loudness.input_lra}:measured_thresh=${loudness.input_thresh}:offset=${loudness.target_offset}:linear=true`,
    '-movflags',
    '+faststart',
    final,
  ],
  {cwd: root, stdio: 'inherit'},
);

const digest = createHash('md5').update(readFileSync(final)).digest('hex');
const size = statSync(final).size;
console.log(`MP4 final: ${final} (${(size / 1024 / 1024).toFixed(1)} MB, md5 ${digest})`);
