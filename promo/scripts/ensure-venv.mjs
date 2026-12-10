import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import path from 'node:path';

export const PROMO = process.cwd();

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {stdio: 'inherit', cwd: PROMO, ...options});
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} saiu com código ${result.status}`);
  }
}

/**
 * Garante o .venv com Python 3.11 e as dependências de voice/requirements.txt.
 * O marcador .venv/.requirements.sha256 evita reinstalar a cada execução.
 */
export function ensureVenv() {
  const python = existsSync('/opt/homebrew/bin/python3.11') ? '/opt/homebrew/bin/python3.11' : 'python3.11';
  if (!existsSync(path.join(PROMO, '.venv', 'bin', 'python'))) {
    console.log('Criando promo/.venv com Python 3.11 ...');
    run(python, ['-m', 'venv', '.venv']);
  }

  const requirements = readFileSync(path.join(PROMO, 'voice', 'requirements.txt'));
  const hash = createHash('sha256').update(requirements).digest('hex');
  const marker = path.join(PROMO, '.venv', '.requirements.sha256');
  const current = existsSync(marker) ? readFileSync(marker, 'utf8').trim() : '';
  if (current !== hash) {
    console.log('Instalando voice/requirements.txt no .venv ...');
    run(path.join(PROMO, '.venv', 'bin', 'pip'), ['install', '-r', 'voice/requirements.txt']);
    writeFileSync(marker, `${hash}\n`);
  }
}

export function runPython(script, args = []) {
  run(path.join(PROMO, '.venv', 'bin', 'python'), [script, ...args]);
}
