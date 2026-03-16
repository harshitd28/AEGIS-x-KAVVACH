# Deploy AEGIS backend on Render (free)

Follow these steps to deploy the **backend** to Render. After that, deploy the frontend (e.g. Vercel) and set `NEXT_PUBLIC_API_URL` to your Render backend URL.

---

## 1. One-click from repo

1. Go to **[Render Dashboard](https://dashboard.render.com)** and sign in (or create a free account).
2. Click **New +** → **Blueprint**.
3. Connect your **GitHub** account if needed, then select the repo **AEGIS** (e.g. `harshitd28/AEGIS`).
4. Render will detect `render.yaml` and show the **aegis-backend** service. Click **Apply**.

---

## 2. Add API key

1. After the blueprint is created, open the **aegis-backend** service.
2. Go to **Environment**.
3. Add **at least one** of:
   - **GEMINI_API_KEY** = your Google AI (Gemini) key — [Get one here](https://aistudio.google.com/apikey)
   - **OPENAI_API_KEY** = your OpenAI key (starts with `sk-...`)
   - **ANTHROPIC_API_KEY** = your Anthropic key (for Claude)
4. If you use **only Gemini**, leave the others empty; AEGIS will use `gemini-flash-latest` by default.
5. Save. Render will redeploy automatically.

---

## 3. Get your backend URL

- In the service page, copy the **URL** at the top (e.g. `https://aegis-backend.onrender.com`).
- Use this as the API URL for the frontend.

---

## 4. Deploy the frontend (Vercel)

1. Go to **[Vercel](https://vercel.com)** → Add New → Project → Import **AEGIS**.
2. Set **Root Directory** to `frontend`.
3. Add **Environment Variable**:
   - Name: `NEXT_PUBLIC_API_URL`
   - Value: `https://aegis-backend.onrender.com` (your actual Render URL from step 3)
4. Deploy. Your portal URL is the Vercel URL (e.g. `https://aegis-xxx.vercel.app`).

Share that Vercel URL with your team; CISO and employees log in there.

---

## Optional: Frontend on Render too

If you prefer both on Render:

1. In Render Dashboard → **New +** → **Web Service**.
2. Connect the same repo, set **Root Directory** to `frontend`.
3. **Build Command:** `npm install && npm run build`
4. **Start Command:** `npm run start`
5. Add env var **NEXT_PUBLIC_API_URL** = your backend URL (e.g. `https://aegis-backend.onrender.com`).
6. Deploy. Use this service’s URL as the portal.

---

## Free tier notes

- **Render free** backend may spin down after ~15 min of no traffic; the first request after that can be slow (cold start).
- Add **GEMINI_API_KEY**, **OPENAI_API_KEY**, or **ANTHROPIC_API_KEY** so Kavvach can call the LLM; without it, requests may fail.
