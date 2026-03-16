#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# Python deps (install if fastapi or spacy missing, then download spaCy model)
if ! python3 -c "import fastapi" 2>/dev/null || ! python3 -c "import spacy" 2>/dev/null; then
  echo "Installing Python dependencies..."
  (cd backend && pip install -r requirements.txt)
fi
if ! python3 -c "import spacy; spacy.load('en_core_web_sm')" 2>/dev/null; then
  echo "Downloading spaCy model..."
  (cd backend && python3 -m spacy download en_core_web_sm)
fi

# Frontend deps
if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  (cd frontend && npm install)
fi

# .env
if [ ! -f "backend/.env" ] && [ -f ".env.example" ]; then
  cp .env.example backend/.env
  echo "Created backend/.env from .env.example"
fi

# Start backend
(cd backend && uvicorn main:app --port 8000) &
BEPID=$!
# Start frontend
(cd frontend && npm run dev) &
FEPID=$!

# Wait for health
echo "Waiting for backend..."
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -s http://localhost:8000/ >/dev/null 2>&1; then break; fi
  sleep 1
done
echo "Waiting for frontend..."
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -s http://localhost:3000/ >/dev/null 2>&1; then break; fi
  sleep 1
done

echo ""
echo "═══════════════════════════════════════════════"
echo "  AEGIS AI Governance Proxy Hub is running!"
echo "═══════════════════════════════════════════════"
echo "  Dashboard: http://localhost:3000"
echo "  API:       http://localhost:8000"
echo "  Health:    http://localhost:8000/api/health"
echo "═══════════════════════════════════════════════"
echo ""
echo "Backend PID: $BEPID  Frontend PID: $FEPID"
echo "To stop: kill $BEPID $FEPID  or run ./stop.sh"
if command -v open >/dev/null 2>&1; then
  open http://localhost:3000 2>/dev/null || true
fi
wait
