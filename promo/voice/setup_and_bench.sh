#!/usr/bin/env bash
# Reproduz o ambiente da bateria de vozes (Python 3.11) e roda tudo.
# Uso: bash voice/setup_and_bench.sh   (a partir de promo/)
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -d .venv ]]; then
  /opt/homebrew/bin/python3.11 -m venv .venv
fi

.venv/bin/pip install -r voice/requirements.txt
node script/falado.mjs
node script/check_citacoes.mjs
.venv/bin/python voice/bench/run_bench.py
