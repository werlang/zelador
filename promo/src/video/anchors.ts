import definitions from './anchors.json';
import {timing} from './timing';

export type AnchorDefinition = {
  scene: number;
  sentence: number;
  element: string;
};

export type Anchor = AnchorDefinition & {
  /** Início da frase, relativo ao começo da cena. */
  start: number;
  /** Início da frase no vídeo inteiro. */
  globalStart: number;
};

const definitionsTyped = definitions as AnchorDefinition[];

export const ANCHORS: Anchor[] = definitionsTyped.map((definition) => {
  const scene = timing.scenes.find((item) => item.number === definition.scene);
  if (!scene) throw new Error(`âncora: cena ${definition.scene} não existe`);
  const sentence = scene.sentences[definition.sentence];
  if (!sentence) {
    throw new Error(`âncora: cena ${definition.scene} não tem a frase ${definition.sentence}`);
  }
  return {
    ...definition,
    start: sentence.start - scene.start,
    globalStart: sentence.start,
  };
});

/** Tempo (em segundos, local à cena) em que a frase da âncora começa. */
export const anchorTime = (scene: number, element: string): number => {
  const anchor = ANCHORS.find((item) => item.scene === scene && item.element === element);
  if (!anchor) throw new Error(`âncora ausente: cena ${scene}, elemento ${element}`);
  return anchor.start;
};
