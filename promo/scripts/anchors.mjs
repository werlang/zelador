import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const timing = JSON.parse(readFileSync(path.join(root, 'out', 'timing.json'), 'utf8'));
const definitions = JSON.parse(readFileSync(path.join(root, 'src', 'video', 'anchors.json'), 'utf8'));

const anchors = definitions.map((definition) => {
  const scene = timing.scenes.find((item) => item.number === definition.scene);
  if (!scene) throw new Error(`âncora: cena ${definition.scene} não existe`);
  const sentence = scene.sentences[definition.sentence];
  if (!sentence) throw new Error(`âncora: cena ${definition.scene} não tem a frase ${definition.sentence}`);
  const delta = Math.abs(sentence.start - sentence.start);
  return {
    scene: definition.scene,
    sentence: definition.sentence,
    element: definition.element,
    start: sentence.start,
    sceneStart: scene.start,
    localStart: sentence.start - scene.start,
    delta,
  };
});

const scenes = [...new Set(anchors.map((anchor) => anchor.scene))].sort((a, b) => a - b);
const missing = timing.scenes.filter((scene) => !scenes.includes(scene.number)).map((scene) => scene.number);
if (missing.length) throw new Error(`cenas sem âncora: ${missing.join(', ')}`);

writeFileSync(
  path.join(root, 'out', 'anchors.json'),
  JSON.stringify({count: anchors.length, scenes, anchors}, null, 2) + '\n',
  'utf8',
);
console.log(`âncoras: ${anchors.length} em ${scenes.length} cenas`);
