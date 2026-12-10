#!/usr/bin/env node
/**
 * Confere se toda citação (arquivo:linha ou arquivo:linhaA-linhaB) do roteiro
 * aponta para um arquivo existente do repositório e para linhas dentro dele.
 *
 * Uso: node script/check_citacoes.mjs   (a partir de promo/)
 * Sai com código 1 se houver citação quebrada.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const ROTEIRO = path.join(HERE, 'roteiro.md');
const CITACAO = /\(([A-Za-z0-9_./-]+\.(?:md|bat|cmd|ps1|xaml|sh|txt|json|exe)):(\d+)(?:-(\d+))?\)/g;

const markdown = await readFile(ROTEIRO, 'utf8');
const cache = new Map();
const erros = [];
const vistas = new Set();

for (const match of markdown.matchAll(CITACAO)) {
  const [, arquivo, inicioTexto, fimTexto] = match;
  const chave = `${arquivo}:${inicioTexto}${fimTexto ? `-${fimTexto}` : ''}`;
  if (vistas.has(chave)) continue;
  vistas.add(chave);

  if (!cache.has(arquivo)) {
    try {
      cache.set(arquivo, (await readFile(path.join(REPO, arquivo), 'utf8')).split(/\r?\n/));
    } catch {
      erros.push(`${chave}: arquivo não encontrado`);
      cache.set(arquivo, null);
      continue;
    }
  }

  const linhas = cache.get(arquivo);
  if (!linhas) continue;
  const inicio = Number(inicioTexto);
  const fim = fimTexto ? Number(fimTexto) : inicio;
  if (inicio < 1 || fim > linhas.length || inicio > fim) {
    erros.push(`${chave}: intervalo fora do arquivo (${linhas.length} linhas)`);
  }
}

if (erros.length > 0) {
  console.error(`Citações quebradas (${erros.length}):`);
  for (const erro of erros) console.error(`  - ${erro}`);
  process.exit(1);
}

console.log(`${vistas.size} citações únicas verificadas; todas apontam para arquivo e linhas existentes.`);
