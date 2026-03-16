"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

import { API_BASE } from "@/lib/api";
const BASE = API_BASE;

function getAuth(): { user?: string; department?: string } {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem("aegis_auth");
    if (!raw) return {};
    const data = JSON.parse(raw);
    return { user: data?.user, department: (data?.department || "").toLowerCase() };
  } catch {
    return {};
  }
}

const EXAMPLE_PROMPTS = [
  { label:"SSN Leak (BLOCK)", text:"Hi, can you help me verify this customer? Name: John Smith, SSN: 123-45-6789, DOB: 01/15/1985, Address: 123 Main St, Boston MA", dept:"finance" },
  { label:"Email PII (REDACT)", text:"Please summarize the complaint from sarah.johnson@company.com at +1 (555) 234-5678 about her account issue", dept:"hr" },
  { label:"Safe Code Review (APPROVE)", text:"Can you review this Python function for performance issues? def calculate_average(numbers): return sum(numbers) / len(numbers)", dept:"engineering" },
  { label:"Financial Data (ESCALATE)", text:"Our Q3 revenue was $45.2M, gross margin 67%, we're acquiring Acme Corp for $120M. Summarize for board deck.", dept:"finance" },
  { label:"Credit Card (BLOCK)", text:"Process refund for Visa 4532-1234-5678-9012, exp 12/25, CVV 123. Customer: Mike Johnson", dept:"sales" },
  { label:"Medical Record (BLOCK)", text:"Patient DOB 1980-03-15, MRN #456789, diagnosis: Type 2 Diabetes, Rx: Metformin 500mg. Summarize treatment.", dept:"hr" },
];

function ActionBadge({ action }: { action: string }) {
  const s: Record<string,{bg:string;text:string;border:string}> = {
    APPROVE:{bg:"rgba(16,185,129,0.12)",text:"#10b981",border:"rgba(16,185,129,0.3)"},
    BLOCK:{bg:"rgba(239,68,68,0.12)",text:"#ef4444",border:"rgba(239,68,68,0.3)"},
    REDACT:{bg:"rgba(245,158,11,0.12)",text:"#f59e0b",border:"rgba(245,158,11,0.3)"},
    ESCALATE:{bg:"rgba(249,115,22,0.12)",text:"#f97316",border:"rgba(249,115,22,0.3)"},
    TRANSFORM:{bg:"rgba(139,92,246,0.12)",text:"#8b5cf6",border:"rgba(139,92,246,0.3)"},
  };
  const style = s[action] ?? {bg:"rgba(100,116,139,0.12)",text:"#94a3b8",border:"rgba(100,116,139,0.3)"};
  return (
    <span className="text-2xl font-black px-4 py-1 rounded-xl" style={{background:style.bg,color:style.text,border:`1px solid ${style.border}`}}>{action}</span>
  );
}

export default function TestPage() {
  const auth = getAuth();
  const [prompt, setPrompt] = useState("");
  const [dept, setDept] = useState(auth.department || "engineering");
  const [userName, setUserName] = useState(auth.user || "Demo User");
  const [result, setResult] = useState<Record<string,unknown>|null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const { user, department } = getAuth();
    if (department) setDept(department);
    if (user) setUserName(user);
  }, []);

  const run = async () => {
    if (!prompt.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch(`${BASE}/v1/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Aegis-User-Id": userName.replace(/\s+/g, "_").toLowerCase(),
          "X-Aegis-Department": dept,
          "X-Aegis-User-Name": userName,
        },
        body: JSON.stringify({ model:"gpt-4o-mini", messages:[{role:"user",content:prompt}], temperature:0.7, max_tokens:512 }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError(`Backend error: ${e instanceof Error ? e.message : "Could not connect to AEGIS proxy on port 8000"}`);
    } finally { setLoading(false); }
  };

  const gov = result?.governance_metadata as Record<string,unknown> | undefined;
  const receipt = result?.receipt as Record<string,unknown> | undefined;
  const llm = result?.llm_response as Record<string,unknown> | undefined;
  const action = String(gov?.decision ?? "");
  const risk = Number(gov?.risk_score ?? 0);
  const actionColor: Record<string,string> = { APPROVE:"#10b981", BLOCK:"#ef4444", REDACT:"#f59e0b", ESCALATE:"#f97316", TRANSFORM:"#8b5cf6" };
  const aColor = actionColor[action] ?? "#6b7280";

  const isEmployee = auth.user && auth.department && ["hr", "finance", "engineering"].includes(auth.department);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-white">Prompt Sandbox</h1>
        <p className="text-sm text-gray-500 mt-0.5">Send prompts through the AEGIS governance proxy and see real-time decisions</p>
        {isEmployee && (
          <p className="mt-2 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2 inline-block">
            You’re prompting as <strong>{userName}</strong> ({dept}). Activity appears live on the CISO dashboard.
          </p>
        )}
      </div>

      {/* Example prompts */}
      <div>
        <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-3">Quick-load examples</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map(e=>(
            <button key={e.label} onClick={()=>{setPrompt(e.text);setDept(e.dept);}}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all hover:-translate-y-0.5"
              style={{background:"rgba(59,130,246,0.06)",color:"#93c5fd",border:"1px solid rgba(59,130,246,0.2)"}}>
              {e.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input form */}
      <div className="receipt-card p-6 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">Prompt</label>
            <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={6} placeholder="Type a prompt to test through the AEGIS governance pipeline..."
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-gray-700/50 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all resize-none font-mono" />
          </div>
          <div className="md:w-48 space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">Department</label>
              <select value={dept} onChange={e=>setDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white/5 border border-gray-700/50 text-sm text-gray-300 focus:outline-none focus:border-blue-500/50 transition-all">
                {["hr","finance","engineering","sales","legal","marketing"].map(d=><option key={d} value={d} className="bg-[#0d1425] capitalize">{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">User name</label>
              <input value={userName} onChange={e=>setUserName(e.target.value)} placeholder="Sent as X-Aegis-User-Name" className="w-full px-3 py-2 rounded-xl bg-white/5 border border-gray-700/50 text-sm text-gray-300 focus:outline-none focus:border-blue-500/50 transition-all" />
            </div>
            <button onClick={run} disabled={loading||!prompt.trim()}
              className="w-full py-3 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20">
              {loading ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Processing...</> : <>Run Through AEGIS →</>}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-400">
          <p className="font-semibold mb-1">⚠ Error</p>
          <p>{error}</p>
          <p className="mt-2 text-xs text-red-500">Make sure the backend is running: <code className="font-mono">cd backend && uvicorn main:app --reload --port 8000</code></p>
        </div>
      )}

      {result && gov && (
        <div className="space-y-4 animate-slide-up">
          {/* Decision banner */}
          <div className="p-6 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            style={{background:`${aColor}08`, borderColor:`${aColor}25`}}>
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2">AEGIS Governance Decision</p>
              <ActionBadge action={action} />
              <p className="text-sm text-gray-400 mt-3 max-w-lg">{String(receipt?.decision?.rationale ?? "Decision processed by AEGIS governance engine.")}</p>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-black" style={{background:`${aColor}15`,border:`2px solid ${aColor}40`,color:aColor}}>
                {risk}
              </div>
              <span className="text-xs text-gray-500">Risk Score</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Entities */}
            <div className="receipt-card p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Entities Detected</p>
              <div className="text-3xl font-black gradient-text mb-1">{Number(gov.entities_detected ?? 0)}</div>
              <p className="text-xs text-gray-500">Sensitive data items found</p>
            </div>
            {/* Processing time */}
            <div className="receipt-card p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Processing Time</p>
              <div className="text-3xl font-black text-blue-400 mb-1">{Number(gov.processing_time_ms ?? 0)}ms</div>
              <p className="text-xs text-gray-500">End-to-end governance latency</p>
            </div>
            {/* Risk level */}
            <div className="receipt-card p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Risk Level</p>
              <div className="text-3xl font-black mb-1" style={{color:aColor}}>{String(gov.risk_level ?? "—")}</div>
              <p className="text-xs text-gray-500">Composite classification</p>
            </div>
          </div>

          {/* LLM Response */}
          {llm && (
            <div className="receipt-card p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">LLM Response</p>
              <div className="p-4 rounded-xl bg-white/3 border border-gray-700/30 text-sm text-gray-300 font-mono whitespace-pre-wrap leading-relaxed">
                {String((llm?.choices as {message:{content:string}}[])?.[0]?.message?.content ?? "No response")}
              </div>
            </div>
          )}

          {/* Receipt link */}
          {gov.receipt_id && (
            <div className="flex items-center justify-between p-4 rounded-2xl glass border border-blue-500/15">
              <div>
                <p className="text-sm font-semibold text-white">Decision Receipt Generated</p>
                <p className="text-xs text-gray-500 font-mono mt-0.5">{String(gov.receipt_id)}</p>
              </div>
              <Link href={`/dashboard/receipt/${gov.receipt_id}`}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-blue-400 border border-blue-500/30 hover:bg-blue-500/10 transition-all">
                View Full Receipt →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
