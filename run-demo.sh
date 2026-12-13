#!/usr/bin/env bash
# run-demo.sh - start the Letters demo with the model route this machine has.
# The key is read from the environment (or ~/.hermes/.env), never written here.
set -euo pipefail
cd "$(dirname "$0")"
if [ -f "$HOME/.hermes/.env" ]; then set -a; . "$HOME/.hermes/.env"; set +a; fi
export LETTERS_BASE_URL="${LETTERS_BASE_URL:-https://api.wflabs.ai.id/v1}"
export LETTERS_MODEL="${LETTERS_MODEL:-wf/subq-savant-1.4}"
export LETTERS_API_KEY="${LETTERS_API_KEY:-${HERMES_CUSTOM_API_WFLABS_AI_ID_6B2B9580_API_KEY:-}}"
export PORT="${PORT:-8787}"
exec node server.ts
