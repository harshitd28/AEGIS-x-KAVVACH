# AEGIS — AI Governance Proxy Hub

Enterprise AI Governance & Compliance Platform. AEGIS sits between employees and LLM APIs to detect PII, evaluate policies, score risk, and enforce governance before forwarding prompts.

## Setup

### Backend
```bash
cd backend && pip install -r requirements.txt && python -m spacy download en_core_web_sm
```
Or run: `cd backend && ./setup.sh` or from repo root: `./start.sh`  
*(If spacy build fails on Mac, install Xcode CLI first: `xcode-select --install`.)*

### Frontend
```bash
cd frontend && npm install
```

### Run backend
```bash
cd backend && uvicorn main:app --reload --port 8000
```

### Run frontend
```bash
cd frontend && npm run dev
```

### API keys
Copy `.env.example` to `backend/.env`. Use at least one key:
- **Only Anthropic (Claude):** Set `ANTHROPIC_API_KEY` and leave `OPENAI_API_KEY` empty. AEGIS will use Claude by default for proxy requests.
- **Only OpenAI:** Set `OPENAI_API_KEY`; requests use the default GPT model.
- **Both:** The model name in each request selects the provider (e.g. `claude-sonnet-4-20250514` vs `gpt-4o-mini`).

## Project structure
- `backend/` — FastAPI proxy, PII detection, policy engine, risk scoring, decision engine, receipt generator, storage
- `frontend/` — Next.js dashboard (App Router, TypeScript, Tailwind, shadcn/ui)

## Deploy (for your friend)
See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for hosting the frontend (e.g. Vercel) and backend (e.g. PythonAnywhere), and how to connect the team to one portal URL.
