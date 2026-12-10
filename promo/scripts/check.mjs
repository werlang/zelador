import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync, unlinkSync} from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const timing = JSON.parse(readFileSync(path.join(root, 'out', 'timing.json'), 'utf8'));
const mp4 = path.join(root, 'out', 'zelador-como-usar.mp4');
const srtPath = path.join(root, 'out', 'zelador-como-usar.srt');
const python = path.join(root, '.venv', 'bin', 'python');

const results = [];
const add = (name, ok, detail) => {
  results.push({name, ok, detail});
  console.log(`${ok ? '✓' : '✗'} ${name}: ${detail}`);
};

const md5 = (file) => createHash('md5').update(readFileSync(file)).digest('hex');
const run = (command, args) => execFileSync(command, args, {cwd: root, encoding: 'utf8'});
const ffprobeJson = (args) => JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', ...args]));

let probe = null;
if (existsSync(mp4)) {
  probe = ffprobeJson(['-show_format', '-show_streams', '-show_chapters', mp4]);
}
const video = probe?.streams?.find((stream) => stream.codec_type === 'video');
const audio = probe?.streams?.find((stream) => stream.codec_type === 'audio');
const duration = probe ? Number(probe.format.duration) : 0;
const sizeBytes = existsSync(mp4) ? statSync(mp4).size : 0;
const bitrateKbps = probe ? Number(probe.format.bit_rate) / 1000 : 0;

add(
  '1. MP4 1920×1080 30 fps h264+aac, 150–270 s',
  Boolean(probe) &&
    video?.codec_name === 'h264' &&
    audio?.codec_name === 'aac' &&
    video?.width === 1920 &&
    video?.height === 1080 &&
    video?.r_frame_rate === '30/1' &&
    duration >= 150 &&
    duration <= 270 &&
    sizeBytes <= 150 * 1024 * 1024,
  probe
    ? `${video?.codec_name} ${video?.width}×${video?.height} ${video?.r_frame_rate}fps + ${audio?.codec_name}, ${duration.toFixed(2)}s, ${bitrateKbps.toFixed(0)} kb/s, ${(sizeBytes / 1024 / 1024).toFixed(1)} MB, md5 ${md5(mp4)}`
    : 'arquivo ausente',
);

const chapters = probe?.chapters ?? [];
const chapterDurationsOk =
  chapters.length === timing.scenes.length &&
  chapters.every((chapter, index) => {
    const scene = timing.scenes[index];
    const start = Number(chapter.start_time);
    const end = Number(chapter.end_time);
    return (
      Math.abs(start - scene.start) <= 0.5 &&
      Math.abs(end - scene.end) <= 0.5 &&
      Math.abs(end - start - scene.duration) <= 0.5 &&
      (chapter.tags?.title ?? '') === scene.title
    );
  });
add(
  '2. Duração de cada cena = áudio + padding (±0,5 s)',
  chapterDurationsOk,
  chapters.length
    ? `${chapters.length} capítulos: ${chapters.map((chapter) => Number(chapter.end_time - chapter.start_time).toFixed(2)).join(', ')}`
    : 'sem capítulos',
);

let loudness = null;
if (existsSync(mp4)) {
  const measure = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', mp4, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
    {cwd: root, encoding: 'utf8'},
  );
  const output = `${measure.stdout ?? ''}\n${measure.stderr ?? ''}`;
  const blocks = [...output.matchAll(/\{[\s\S]*?\}/g)].map((match) => match[0]);
  const block = blocks.reverse().find((item) => item.includes('input_i'));
  loudness = block ? JSON.parse(block) : null;
}
const integrated = loudness ? Number(loudness.input_i) : NaN;
const truePeak = loudness ? Number(loudness.input_tp) : NaN;
add(
  '3. Loudness −16 ±1 LUFS, true peak ≤ −1 dBTP',
  integrated >= -17 && integrated <= -15 && truePeak <= -1,
  loudness ? `integrado ${integrated.toFixed(2)} LUFS, true peak ${truePeak.toFixed(2)} dBTP` : 'sem leitura',
);

let audioCheck = null;
if (existsSync(mp4) && existsSync(python)) {
  try {
    audioCheck = JSON.parse(run(python, ['scripts/check_audio.py', '--mp4', mp4]));
  } catch (error) {
    audioCheck = {error: String(error)};
  }
}
add(
  '4. Música 15–20 dB abaixo da voz nos trechos de fala',
  Boolean(audioCheck) && audioCheck.differenceDb >= 15 && audioCheck.differenceDb <= 20,
  audioCheck?.differenceDb !== undefined
    ? `${audioCheck.differenceDb.toFixed(1)} dB (voz ${audioCheck.voiceRmsDb} dB, música ${audioCheck.musicRmsDb} dB)`
    : audioCheck?.error ?? 'sem leitura',
);

add(
  '5. WER ≤ 15% (faster-whisper small pt no MP4 final)',
  Boolean(audioCheck) && audioCheck.wer <= 0.15,
  audioCheck?.wer !== undefined
    ? `${(audioCheck.wer * 100).toFixed(1)}% (${audioCheck.hypothesisWords}/${audioCheck.referenceWords} palavras)`
    : audioCheck?.error ?? 'sem leitura',
);

const parseTime = (value) => {
  const [hours, minutes, rest] = value.trim().split(':');
  const [seconds, millis] = rest.split(',');
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds) + Number(millis) / 1000;
};

let srtCheck = {ok: false, detail: 'arquivo ausente'};
if (existsSync(srtPath)) {
  const blocks = readFileSync(srtPath, 'utf8').trim().split(/\n\s*\n/);
  const cues = blocks.map((block) => {
    const lines = block.split('\n');
    const [startText, endText] = lines[1].split(' --> ');
    return {start: parseTime(startText), end: parseTime(endText), text: lines.slice(2).join(' ').trim()};
  });
  const expected = timing.scenes.flatMap((scene) => scene.sentences);
  const textOk =
    cues.length === expected.length &&
    cues.every((cue, index) => cue.text === expected[index].text.trim());
  const timeOk =
    cues.length === expected.length &&
    cues.every((cue, index) => Math.abs(cue.start - expected[index].start) <= 0.05 && Math.abs(cue.end - expected[index].end) <= 0.05);
  const noOverlap = cues.every((cue, index) => index === 0 || cue.start >= cues[index - 1].end - 0.001);
  const within = cues.every((cue) => cue.end <= duration + 0.05);
  srtCheck = {
    ok: textOk && timeOk && noOverlap && within,
    detail: `${cues.length} legendas, texto ${textOk ? 'ok' : 'divergente'}, tempos ${timeOk ? 'ok' : 'divergentes'}, ${noOverlap ? 'sem sobreposição' : 'sobrepostas'}, ${within ? 'dentro da duração' : 'fora da duração'}`,
  };
}
add('6. SRT cobre todas as frases, sem sobreposição', srtCheck.ok, srtCheck.detail);

const stillFiles = timing.scenes.map((scene) => path.join(root, 'out', 'stills', `cena-${String(scene.number).padStart(2, '0')}.png`));
let stillsOk = stillFiles.every((file) => existsSync(file));
let stillDetail = `${stillFiles.filter((file) => existsSync(file)).length}/${stillFiles.length} stills`;
if (stillsOk) {
  const dimensions = stillFiles.map((file) =>
    run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).trim(),
  );
  stillsOk = dimensions.every((value) => value === '1920,1080');
  stillDetail += `, dimensões ${dimensions[0]}`;
}
add('7. Um still 1920×1080 por cena', stillsOk, stillDetail);

const mainMusic = path.join(root, 'public', 'music', 'zelador-music.wav');
const expectedPath = path.join(root, 'music', 'expected.json');
const musicA = path.join(root, 'out', 'audio', 'check-music-a.wav');
const musicB = path.join(root, 'out', 'audio', 'check-music-b.wav');
let musicOk = false;
let musicDetail = 'arquivo ausente';
if (existsSync(mainMusic) && existsSync(expectedPath) && existsSync(python)) {
  const expected = JSON.parse(readFileSync(expectedPath, 'utf8'));
  const timingHash = createHash('sha256').update(readFileSync(path.join(root, 'out', 'timing.json'))).digest('hex');
  run(python, ['music/generate.py', '--out', musicA, '--no-expected']);
  run(python, ['music/generate.py', '--out', musicB, '--no-expected']);
  const mainHash = md5(mainMusic);
  const aHash = md5(musicA);
  const bHash = md5(musicB);
  const same = mainHash === aHash && aHash === bHash;
  const timingMatches = timingHash === expected.timingSha256;
  musicOk = same && timingMatches && mainHash === expected.md5;
  musicDetail = same
    ? `md5 ${mainHash}; esperado ${expected.md5}; timing ${timingMatches ? 'confere' : 'divergente'}`
    : `gerações divergentes: ${aHash} vs ${bHash} (main ${mainHash}, esperado ${expected.md5})`;
  unlinkSync(musicA);
  unlinkSync(musicB);
}
add('8. Música determinística (mesma seed e mesmo timing ⇒ mesmo md5)', musicOk, musicDetail);

const anchorsPath = path.join(root, 'out', 'anchors.json');
let anchorsOk = false;
let anchorsDetail = 'out/anchors.json ausente';
if (existsSync(anchorsPath)) {
  const anchorData = JSON.parse(readFileSync(anchorsPath, 'utf8'));
  const byScene = new Map();
  for (const anchor of anchorData.anchors ?? []) {
    byScene.set(anchor.scene, (byScene.get(anchor.scene) ?? 0) + 1);
    const scene = timing.scenes.find((item) => item.number === anchor.scene);
    const sentence = scene?.sentences?.[anchor.sentence];
    const valid = Boolean(scene && sentence && anchor.element && Math.abs(anchor.start - sentence.start) <= 0.3);
    if (!valid) anchorsOk = false;
  }
  const allScenes = timing.scenes.every((scene) => (byScene.get(scene.number) ?? 0) >= 1);
  const anchorStills = existsSync(path.join(root, 'out', 'stills'))
    ? readdirSync(path.join(root, 'out', 'stills')).filter((name) => name.startsWith('anchor-') && name.endsWith('.png'))
    : [];
  const stillsOk = anchorStills.length >= 3;
  anchorsOk = (anchorData.anchors ?? []).every((anchor) => {
    const scene = timing.scenes.find((item) => item.number === anchor.scene);
    const sentence = scene?.sentences?.[anchor.sentence];
    return Boolean(scene && sentence && anchor.element && Math.abs(anchor.start - sentence.start) <= 0.3);
  }) && allScenes && stillsOk;
  anchorsDetail = `${anchorData.anchors?.length ?? 0} âncoras em ${byScene.size}/10 cenas, ${anchorStills.length} stills de âncora`;
}
add('9. Âncoras frase → elemento dentro de ±0,3 s', anchorsOk, anchorsDetail);

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram.`);
if (failed.length > 0) {
  console.error(`Falharam: ${failed.map((item) => item.name).join('; ')}`);
  process.exit(1);
}
