import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const timing = JSON.parse(readFileSync(path.join(root, 'out', 'timing.json'), 'utf8'));

const escape = (value) => value.replace(/\\/g, '\\\\').replace(/=/g, '\\=').replace(/;/g, '\\;').replace(/\n/g, ' ');

const blocks = timing.scenes.map((scene) => {
  return [
    '[CHAPTER]',
    'TIMEBASE=1/1000',
    `START=${Math.round(scene.start * 1000)}`,
    `END=${Math.round(scene.end * 1000)}`,
    `title=${escape(scene.title)}`,
  ].join('\n');
});

const metadata = [';FFMETADATA1', ...blocks].join('\n') + '\n';
mkdirSync(path.join(root, 'out'), {recursive: true});
writeFileSync(path.join(root, 'out', 'chapters.txt'), metadata, 'utf8');
console.log(`capítulos: ${timing.scenes.length}`);
