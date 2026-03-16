# Live CISO + Employee Demo (for Judges)

This guide explains how to run a **live demo** where three employees (one per department) send prompts while you (the CISO) monitor everything from the dashboard.

## 1. Credentials

| Role | Email | Password | Department |
|------|--------|----------|------------|
| **CISO (you)** | ciso@company.com | Shield@2025 | Security |
| **HR employee** | hr@company.com | HR@demo2025 | hr |
| **Finance employee** | finance@company.com | Finance@demo2025 | finance |
| **Engineering employee** | eng@company.com | Eng@demo2025 | engineering |

Admin (optional): admin@aegis.ai / AEGIS@2025.

## 2. How to run the demo

### Start backend and frontend

```bash
# Terminal 1: backend
cd backend && uvicorn main:app --reload --port 8000

# Terminal 2: frontend
cd frontend && npm run dev
```

### CISO view (your screen / projector for judges)

1. Open **http://localhost:3000/login** and sign in as **ciso@company.com** / **Shield@2025**.
2. You are redirected to the **Dashboard** (Overview).
3. Open **Dashboard → Decisions** and **Dashboard → Overview** so judges can see:
   - Total scanned, threats blocked, redacted, avg risk.
   - **By Department** (live counts per department).
   - **Dept × Risk Heatmap** (entity types by department).
   - **Live Decision Feed** (each prompt as it happens).
4. Keep this tab/window visible. It auto-refreshes every 8 seconds; new prompts from employees appear in the feed and in department/heatmap.

### Employee prompts (three separate “employees”)

Use **three different browser windows or devices** (or three incognito windows), one per employee:

**Window 1 – HR**

1. Go to **http://localhost:3000/login**.
2. Log in as **hr@company.com** / **HR@demo2025**.
3. Go to **Dashboard → Prompt Sandbox** (or **Dashboard → Kavvach Console** and use the chat).
4. Department and name are pre-filled from login (Priya (HR), hr).
5. Send prompts (e.g. use “Email PII (REDACT)” or type something with PII). Activity shows under **hr** on the CISO dashboard.

**Window 2 – Finance**

1. Log in as **finance@company.com** / **Finance@demo2025**.
2. Open **Dashboard → Prompt Sandbox**.
3. Send prompts (e.g. “Financial Data (ESCALATE)” or “SSN Leak (BLOCK)”). Activity shows under **finance**.

**Window 3 – Engineering**

1. Log in as **eng@company.com** / **Eng@demo2025**.
2. Open **Dashboard → Prompt Sandbox**.
3. Send prompts (e.g. “Safe Code Review (APPROVE)”). Activity shows under **engineering**.

### What judges see

- On the **CISO dashboard**: live totals, **By Department** (hr, finance, engineering), **Dept × Risk Heatmap**, and **Live Decision Feed** with each prompt, decision (APPROVE/REDACT/BLOCK), risk score, and department.
- CISO can open any row to see the full **receipt** (rationale, entities, policies).
- Override controls appear on high-risk decisions so the CISO can Approve or Block and explain.

## 3. One-machine shortcut (no extra windows)

If you only have one browser:

1. Log in as CISO in the main window; keep **Dashboard → Overview** and **Decisions** open.
2. Open a **new incognito/private window**, log in as **hr@company.com**, go to **Prompt Sandbox**, send a few prompts, then close incognito.
3. Open **another incognito window**, log in as **finance@company.com**, send prompts.
4. Repeat for **eng@company.com**.
5. Switch back to the CISO window; within ~8 seconds the new activity appears in the feed, department section, and heatmap.

## 4. Tips

- **Prompt Sandbox** uses the logged-in user’s **name** and **department** for each request (shown in the blue banner when you’re an employee). The backend tags every decision with that user and department, so the dashboard stays accurate.
- For more dramatic effect, use the **Quick-load examples** on the sandbox (SSN, Email PII, Financial Data, etc.) so judges see BLOCK, REDACT, and APPROVE in real time.
- Ensure the **backend** is running and reachable at **http://localhost:8000**; the frontend uses this for all API and proxy calls.
