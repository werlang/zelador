#!/usr/bin/env node
/**
 * Extrai o texto falado de promo/script/roteiro.md e aplica o dicionário de
 * pronúncia de promo/script/pronuncia.json.
 *
 * Regra de casamento do dicionário: cada chave é aplicada como PALAVRA INTEIRA,
 * sem diferenciar maiúsculas de minúsculas. Uma chave casa quando os caracteres
 * imediatamente antes e depois dela não são letra, número nem sublinhado
 * (Unicode). Pontos, barras e hífens fazem parte da chave, então ".sql" casa em
 * "arquivo .sql" mas não dentro de outra palavra. Todas as chaves são aplicadas
 * numa única passada, da mais longa para a mais curta, para uma substituição
 * nunca reprocessar o texto de outra.
 *
 * Entrada:  promo/script/roteiro.md
 * Saída:    promo/script/out/cena-NN.txt         (narração original, sem citações)
 *           promo/script/out/cena-NN.falado.txt  (com o dicionário aplicado)
 *           promo/script/out/narracao.json       (resumo para as próximas rodadas)
 *
 * Uso: node script/falado.mjs   (a partir de promo/)
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const ROTEIRO = path.join(HERE, 'roteiro.md');
const DICIONARIO = path.join(HERE, 'pronuncia.json');
const OUT_DIR = path.join(HERE, 'out');

// Citações factuais do roteiro: (arquivo:linha) ou (arquivo:linhaA-linhaB).
const CITACAO = /\s*\([A-Za-z0-9_./-]+\.(?:md|bat|cmd|ps1|xaml|sh|txt|json|exe):\d+(?:-\d+)?\)/g;

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function criarSubstituidor(dicionario) {
  const chaves = Object.keys(dicionario).sort((a, b) => b.length - a.length);
  if (chaves.length === 0) return (texto) => texto;

  const porMinuscula = new Map(chaves.map((chave) => [chave.toLocaleLowerCase('pt-BR'), dicionario[chave]]));
  const alternancia = chaves.map(escaparRegex).join('|');
  const regex = new RegExp(`(?<![\\p{L}\\p{N}_])(${alternancia})(?![\\p{L}\\p{N}_])`, 'giu');

  return (texto) =>
    texto.replace(regex, (casado) => porMinuscula.get(casado.toLocaleLowerCase('pt-BR')) ?? casado);
}

/** Conta palavras como o vídeo as fala: blocos separados por espaço. */
function contarPalavras(texto) {
  return texto.split(/\s+/).filter(Boolean).length;
}

function limparNarracao(linhas) {
  return linhas
    .map((linha) => linha.replace(/^>\s?/, '').trim())
    .join(' ')
    .replace(CITACAO, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRoteiro(markdown) {
  const cenas = [];
  let cena = null;
  let emNarracao = false;

  for (const linha of markdown.split(/\r?\n/)) {
    const titulo = linha.match(/^## Cena (\d+) — (.+)$/);
    if (titulo) {
      cena = { numero: titulo[1], titulo: titulo[2].trim(), narracao: [] };
      cenas.push(cena);
      emNarracao = false;
      continue;
    }
    if (!cena) continue;
    if (/^\*\*Narração:\*\*/.test(linha)) {
      emNarracao = true;
      continue;
    }
    if (emNarracao && linha.startsWith('>')) {
      cena.narracao.push(linha);
      continue;
    }
    if (emNarracao && linha.trim() === '') continue;
    if (emNarracao && linha.startsWith('**')) {
      emNarracao = false;
    }
  }

  return cenas;
}

const markdown = await readFile(ROTEIRO, 'utf8');
const dicionario = JSON.parse(await readFile(DICIONARIO, 'utf8'));
const substituir = criarSubstituidor(dicionario);
const cenas = parseRoteiro(markdown);

if (cenas.length === 0) {
  throw new Error(`Nenhuma cena encontrada em ${ROTEIRO}`);
}

await mkdir(OUT_DIR, { recursive: true });

const resumo = [];
let total = 0;

for (const cena of cenas) {
  const original = limparNarracao(cena.narracao);
  if (!original) {
    throw new Error(`Cena ${cena.numero} sem narração`);
  }
  const falado = substituir(original);
  const palavras = contarPalavras(original);
  total += palavras;

  const base = `cena-${cena.numero}`;
  await writeFile(path.join(OUT_DIR, `${base}.txt`), `${original}\n`, 'utf8');
  await writeFile(path.join(OUT_DIR, `${base}.falado.txt`), `${falado}\n`, 'utf8');

  resumo.push({
    numero: Number(cena.numero),
    titulo: cena.titulo,
    palavras,
    original,
    falado,
  });

  console.log(`cena ${cena.numero}: ${palavras} palavras — ${cena.titulo}`);
}

await writeFile(
  path.join(OUT_DIR, 'narracao.json'),
  `${JSON.stringify(
    {
      geradoPor: 'promo/script/falado.mjs',
      regraDicionario: 'palavra inteira, sem caixa, Unicode; uma passada da chave mais longa para a mais curta',
      totalPalavras: total,
      cenas: resumo,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

console.log(`\nTotal: ${total} palavras faladas em ${cenas.length} cenas.`);
console.log(`Saída: ${path.relative(ROOT, OUT_DIR)}/`);
