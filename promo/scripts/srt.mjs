import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const timing = JSON.parse(readFileSync(path.join(root, 'out', 'timing.json'), 'utf8'));

const format = (seconds) => {
  const totalMs = Math.round(seconds * 1000);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
};

const cues = [];
for (const scene of timing.scenes) {
  for (const sentence of scene.sentences) {
    cues.push({start: sentence.start, end: sentence.end, text: sentence.text});
  }
}

const srt = cues
  .map((cue, index) => `${index + 1}\n${format(cue.start)} --> ${format(cue.end)}\n${cue.text.trim()}\n`)
  .join('\n');

mkdirSync(path.join(root, 'out'), {recursive: true});
writeFileSync(path.join(root, 'out', 'zelador-como-usar.srt'), srt, 'utf8');
console.log(`SRT: ${cues.length} legendas, ${format(timing.totalDuration)}`);
