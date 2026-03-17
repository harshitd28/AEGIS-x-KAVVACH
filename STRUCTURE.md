# AEGIS — Project structure (quick reference)

**What AEGIS does:** Sits between users and LLM APIs. When someone sends a prompt, AEGIS detects PII, checks policies, scores risk, and either approves, redacts, blocks, or escalates — then forwards to the LLM and logs everything for the CISO.

---

## Root

| Item | Purpose |
|------|--------|
| `README.md` | Setup (backend/frontend install, run, API keys), project structure, link to deploy |
| `DEPLOYMENT.md` | How to host (VPS, Vercel + backend, **PythonAnywhere**), connect team, demo logins |
| `PYTHONANYWHERE.md` | Step-by-step backend deploy on PythonAnywhere + `scripts/deploy_pythonanywhere.sh` |
| `STRUCTURE.md` | This file — what lives where |
| `start.sh` / `stop.sh` | Convenience scripts to run backend + frontend locally |
| `.env.example` | Example env vars for backend (copy to `backend/.env`) |

---

## `backend/` — FastAPI app (proxy + governance)

| File / folder | Purpose |
|---------------|--------|
| **`main.py`** | **Entry point.** Creates FastAPI app, CORS, mounts routers; `/` and `/api/health`; runs with `uvicorn main:app`. |
| **`config.py`** | Loads settings from `backend/.env`: API keys (OpenAI, Anthropic, Gemini), port, frontend URL; picks default model by which key is set. |
| **`requirements.txt`** | Python deps: FastAPI, uvicorn, httpx, pydantic, presidio, spacy, etc. |

### `backend/proxy/`
| File | Purpose |
|------|--------|
| **`router.py`** | **Chat/completions API.** Receives prompt → runs detection, policy, decision, (optional) LLM forward → returns response + receipt. |
| **`forwarder.py`** | Calls OpenAI/Anthropic/Gemini APIs with the (possibly redacted) prompt; mock if no key. |

### `backend/detection/`
| File | Purpose |
|------|--------|
| **`hybrid_detector.py`** | **Main detector.** Combines regex + NER (Presidio) to find PII (names, emails, SSN, etc.) in text. |
| **`regex_detector.py`** | Pattern-based PII (email, phone, SSN, credit card, etc.). |
| **`ner_detector.py`** | NER via Presidio/spacy for names, locations, etc. |

### `backend/policy/`
| File | Purpose |
|------|--------|
| **`engine.py`** | Matches prompt/department against active policies; returns which policies apply (redact, block, etc.). |
| **`policies.json`** | Policy definitions (department, rules, severity, action). |

### `backend/decision/`
| File | Purpose |
|------|--------|
| **`engine.py`** | **Governance decision.** Uses detection + policy + risk → decides: approve, redact, block, escalate, transform. |
| **`redactor.py`** | Replaces PII in text with tokens (reversible redaction). |

### `backend/scoring/`
| File | Purpose |
|------|--------|
| **`risk_scorer.py`** | Computes risk score (0–100) and level from entities + policies. |

### `backend/receipt/`
| File | Purpose |
|------|--------|
| **`generator.py`** | Builds human-readable receipt (what was detected, policies matched, decision, redaction summary). |

### `backend/storage/`
| File | Purpose |
|------|--------|
| **`database.py`** | SQLite DB: decisions, policies, dashboard stats; path `backend/aegis.db`. |
| **`seed.py`** | Seeds demo policies and dashboard stats on startup. |

### `backend/api/`
| File | Purpose |
|------|--------|
| **`dashboard.py`** | **Dashboard API:** stats, recent decisions, logs, health; streaming for logs. |
| **`admin.py`** | Admin API: policy CRUD, upload policies, red-team / test endpoints. |

---

## `frontend/` — Next.js (App Router, TypeScript, Tailwind, shadcn/ui)

| Path | Purpose |
|------|--------|
| **`src/app/layout.tsx`** | Root layout: font, metadata, dark theme, wraps all pages. |
| **`src/app/page.tsx`** | **Landing / home:** hero, “How it works”, marketing. |
| **`src/app/login/page.tsx`** | **Login:** client-side demo users (CISO, Admin, Employees); redirects to dashboard or Kavvach. |
| **`src/app/globals.css`** | Global styles, CSS variables, reveal animations. |
| **`src/lib/api.ts`** | **API base URL:** `NEXT_PUBLIC_API_URL` or `http://localhost:8000`; used by all backend calls. |
| **`src/lib/utils.ts`** | Small helpers (e.g. `cn` for classnames). |

### Marketing (public, no login)
| Path | Purpose |
|------|--------|
| `src/app/about/page.tsx` | About page. |
| `src/app/features/page.tsx` | Features (e.g. Kavvach, governance). |
| `src/app/pricing/page.tsx` | Pricing (INR). |
| `src/components/MarketingNav.tsx` | Nav for landing: About, Pricing, Features, Contact, Log in. |

### Dashboard (after login — CISO / Admin)
| Path | Purpose |
|------|--------|
| **`src/app/dashboard/layout.tsx`** | Dashboard shell: sidebar, top bar, role-based menu (CISO/Admin see all; Employee sees only Kavvach). |
| **`src/app/dashboard/page.tsx`** | **Overview:** stats, health, recent activity. |
| **`src/app/dashboard/decisions/page.tsx`** | List of governed decisions (approve/redact/block, risk, department). |
| **`src/app/dashboard/policies/page.tsx`** | View/manage policies. |
| **`src/app/dashboard/kavvach/page.tsx`** | Chat UI for Kavvach (same as employee view, inside dashboard). |
| **`src/app/dashboard/kavvach/logs/page.tsx`** | Logs view under dashboard. |
| **`src/app/dashboard/receipt/[id]/page.tsx`** | Receipt detail by decision ID. |
| **`src/app/dashboard/redteam/page.tsx`** | Red-team / test prompts. |
| **`src/app/dashboard/test/page.tsx`** | Test page. |

### Standalone (or linked from nav)
| Path | Purpose |
|------|--------|
| `src/app/kavvach/page.tsx` | Kavvach chat (employee view). |
| `src/app/kavvach/logs/page.tsx` | Logs (employee). |
| `src/app/decisions/page.tsx` | Decisions list. |
| `src/app/receipt/[id]/page.tsx` | Receipt by ID. |
| `src/app/redteam/page.tsx` | Red-team. |
| `src/app/test/page.tsx` | Test. |

### Layout & UI
| Path | Purpose |
|------|--------|
| `src/components/layout/Sidebar.tsx` | Dashboard sidebar (nav items by role). |
| `src/components/layout/TopBar.tsx` | Top bar. |
| `src/components/layout/AppShell.tsx` | Wraps dashboard content with sidebar + top bar. |
| `src/components/ui/*.tsx` | shadcn/ui: button, card, input, table, dialog, tabs, etc. |

---

## `scripts/`

| File | Purpose |
|------|--------|
| **`deploy_pythonanywhere.sh`** | Run on PythonAnywhere Bash: clones repo, venv, installs deps, writes `.env`, creates/reloads ASGI site with `pa`. |

---

## Flow (for “how does a prompt get governed?”)

1. **User** sends prompt from **frontend** (Kavvach or dashboard) → POST to **backend** `proxy` (e.g. `/v1/chat/completions` or proxy router).
2. **`proxy/router.py`** → **detection** (hybrid) → **policy/engine** (match policies) → **scoring** (risk) → **decision/engine** (approve/redact/block/…) → **receipt/generator** → optionally **forwarder** (LLM) → **storage/database** (save decision).
3. **Frontend** shows response and receipt; **dashboard** reads from **api/dashboard.py** (stats, decisions, logs).

---

## Likely jury questions — quick answers

- **“Where is the main backend entry?”** → `backend/main.py`; run with `uvicorn main:app`.
- **“Where is PII detection?”** → `backend/detection/hybrid_detector.py` (uses `regex_detector.py` + `ner_detector.py`).
- **“Where are policies defined?”** → `backend/policy/policies.json`; matching logic in `backend/policy/engine.py`.
- **“Where is the governance decision made?”** → `backend/decision/engine.py`.
- **“Where is data stored?”** → SQLite in `backend/storage/database.py`; file `backend/aegis.db`.
- **“Where does the frontend get API URL?”** → `frontend/src/lib/api.ts` (env: `NEXT_PUBLIC_API_URL`).
- **“Where is login?”** → `frontend/src/app/login/page.tsx` (demo users; role decides dashboard vs Kavvach-only).
- **“How do you deploy?”** → Backend: PythonAnywhere (see `PYTHONANYWHERE.md` + `scripts/deploy_pythonanywhere.sh`). Frontend: e.g. Vercel; set `NEXT_PUBLIC_API_URL`.
