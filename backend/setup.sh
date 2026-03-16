#!/usr/bin/env bash
# AEGIS backend setup: install deps and download spaCy model (use same Python for both)
set -e
cd "$(dirname "$0")"
PYTHON="${PYTHON:-python3}"
"$PYTHON" -m pip install -r requirements.txt
"$PYTHON" -m spacy download en_core_web_sm
echo "AEGIS backend setup complete"
