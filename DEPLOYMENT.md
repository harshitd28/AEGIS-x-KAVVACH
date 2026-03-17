# AEGIS — Deploy & Connect Your Team

This guide explains how to **host** AEGIS so your friend (employee) can use it from their laptop and you (CISO) can monitor everything from yours. Everyone connects through **one portal URL**.

---

## How it works

- **One URL** (e.g. `https://aegis.yourcompany.com`): everyone opens the same link.
- **Employees** (your friend): log in → see **Kavvach** only → send prompts there. All prompts go through the AEGIS backend, get governed, and are logged.
- **CISO / Admin** (you): log in → see **full dashboard** (Overview, Decisions, Logs, Policies). You see all activity from all users.

No install on your friend’s laptop: they use the portal in the browser. You use the same portal to monitor.

---

## 1. What you need to host

| Part        | What it is                         | Where it runs        |
|------------|-------------------------------------|----------------------|
| **Backend** | FastAPI proxy (detection, policies, LLM) | A server (VPS or PaaS) |
| **Frontend** | Next.js (login, dashboard, Kavvach)     | Same server or Vercel   |

You need **both** running and reachable on the internet (HTTPS recommended).

---

## 2. Hosting options

### Option A — Single server (simplest for “one URL”)

Use one VPS (e.g. **DigitalOcean**, **Linode**, **Hetzner**, **AWS EC2**).

1. **Backend**
   - On the server: clone repo, install Python deps, set `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in `backend/.env`.
   - Run: `cd backend && uvicorn main:app --host 0.0.0.0 --port 8000`
   - Keep it running (systemd, screen, or PM2).

2. **Frontend**
   - On the same server: `cd frontend && npm install && npm run build`.
   - Run: `npm run start` (or use Nginx to serve the built app).
   - Set env so the browser calls your backend:
     - `NEXT_PUBLIC_API_URL=https://your-server-ip-or-domain:8000`  
     - Or, if you put Nginx in front: `NEXT_PUBLIC_API_URL=https://aegis.yourcompany.com/api` (and proxy `/api` and `/v1` to backend port 8000).

3. **HTTPS**
   - Use **Nginx** (or Caddy) as reverse proxy with a free certificate (e.g. Let’s Encrypt) so the portal is `https://aegis.yourcompany.com`. Point that domain (or subdomain) to your server’s IP.

### Option B — Frontend on Vercel, backend elsewhere

1. **Backend** on **Railway**, **Render**, or a VPS (as above). Note the public URL (e.g. `https://aegis-api.railway.app`).

2. **Frontend** on **Vercel**:
   - Connect your repo to Vercel, deploy the `frontend` folder (or root with root directory set to `frontend`).
   - In Vercel → Project → Settings → Environment Variables, add:
     - `NEXT_PUBLIC_API_URL=https://aegis-api.railway.app`  
     (use your real backend URL.)
   - Redeploy so the frontend uses that API URL.

3. Everyone uses the **Vercel URL** (e.g. `https://aegis.vercel.app`) to open the portal. The app will call your backend automatically.

### Option C — Backend on PythonAnywhere (free tier, ASGI)

Host the AEGIS backend on [PythonAnywhere](https://www.pythonanywhere.com) using their **ASGI (beta)** support. Good for a free, quick backend URL (e.g. `https://YOURUSER.pythonanywhere.com`).

- **Step-by-step:** see **[PYTHONANYWHERE.md](PYTHONANYWHERE.md)** in this repo.
- **Summary:** Sign up → clone this repo on PythonAnywhere → create a virtualenv, install `backend/requirements.txt` → set `GEMINI_API_KEY` (or other keys) in `backend/.env` → use the `pa` CLI to create an ASGI site with uvicorn pointing at `backend` and `main:app` → reload with `pa website reload`.
- **Frontend:** Deploy the frontend (e.g. Vercel) and set `NEXT_PUBLIC_API_URL=https://YOURUSER.pythonanywhere.com` (no trailing slash).
- **Note:** ASGI on PythonAnywhere is experimental; you may need to request it via “Send feedback” on your account page. The site is managed from the command line (`pa website create/get/reload`), not the Web tab.

---

## 3. Configure the frontend to use your backend

The frontend already reads the API base URL from the environment.

- **Local:** defaults to `http://localhost:8000`.
- **Production:** set this when building/running the frontend:

```bash
# Example (Linux/macOS)
export NEXT_PUBLIC_API_URL=https://your-backend-url.com
cd frontend && npm run build && npm run start
```

Or in Vercel / your host’s UI, set:

- **Name:** `NEXT_PUBLIC_API_URL`
- **Value:** `https://your-backend-host` (no trailing slash)

Then **rebuild/redeploy** the frontend so the value is baked in.

---

## 4. How to connect your friend (employee) and you (CISO)

### Step 1 — Share the portal URL

Give everyone the **same** URL, e.g.:

- `https://aegis.yourcompany.com`  
  or  
- `https://your-app.vercel.app`

### Step 2 — Logins (current demo users)

Right now, login is **client-side** with fixed demo users. Use these (or add more in `frontend/src/app/login/page.tsx` and redeploy):

| Role      | Email             | Password      | What they see        |
|-----------|-------------------|---------------|----------------------|
| **CISO**  | ciso@company.com  | Shield@2025    | Full dashboard       |
| **Admin** | admin@aegis.ai    | AEGIS@2025    | Full dashboard       |
| **Employee (HR)**    | hr@company.com       | HR@demo2025     | Kavvach only |
| **Employee (Finance)** | finance@company.com | Finance@demo2025 | Kavvach only |
| **Employee (Engineering)** | eng@company.com | Eng@demo2025 | Kavvach only |

- **You (CISO):** open the URL → Log in → use **ciso@company.com** / **Shield@2025** → you see the full dashboard and can monitor all activity.
- **Your friend (employee):** open the **same** URL → Log in → use e.g. **eng@company.com** / **Eng@demo2025** (or create a new user in the login list and redeploy) → they only see **Kavvach**. Every prompt they send in Kavvach goes through your backend and appears in your dashboard.

### Step 3 — Where you see their activity

- **Decisions:** list of every governed prompt (approve/redact/block, risk, department).
- **Logs:** detailed trail (if your dashboard exposes it).
- **Overview:** high-level stats and health.

All of this is for prompts sent **through the portal** (Kavvach). So “connecting” them = sharing the URL and giving them an employee login; no extra setup on their laptop.

---

## 5. Backend API keys (required for real LLM calls)

On the **backend** server, create `backend/.env` (see `backend/.env.example` if present):

- **OpenAI:** `OPENAI_API_KEY=sk-...`  
- **Anthropic (Claude):** `ANTHROPIC_API_KEY=sk-ant-...`

At least one is needed so Kavvach can call an LLM. Without keys, the proxy may return errors or mock responses.

---

## 6. Quick checklist

- [ ] Backend running and reachable (e.g. `https://your-api.com/api/health` returns OK).
- [ ] Frontend built with `NEXT_PUBLIC_API_URL` set to that backend URL and deployed.
- [ ] HTTPS for the portal (and backend if public).
- [ ] CORS on backend allows your frontend origin (backend already has `allow_origins=["*"]` for development; tighten in production if needed).
- [ ] Share the **single portal URL** with your friend; they use an **employee** login, you use **CISO** login to monitor.

---

## 7. Adding more users (for now)

To add another employee (e.g. another friend):

1. Open `frontend/src/app/login/page.tsx`.
2. Add an entry to the `USERS` array with `role: "Employee"` and the `department` you want (e.g. `"engineering"`, `"hr"`, `"finance"`).
3. Rebuild and redeploy the frontend.
4. Share the new email/password with that person; they use the same portal URL and log in to see Kavvach only.

Later you can replace this with real backend authentication and user management.

---

**Summary:** Host backend + frontend (or frontend on Vercel + backend on Railway/VPS), set `NEXT_PUBLIC_API_URL` to your backend, share one portal URL. Friends log in as employees and use Kavvach; you log in as CISO and monitor on the same portal.
