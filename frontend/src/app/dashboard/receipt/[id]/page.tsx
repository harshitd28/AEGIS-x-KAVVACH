"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";

import { API_BASE } from "@/lib/api";
const BASE = API_BASE;

function RiskGauge({ score }: { score: number }) {
  const color = score < 30 ? "#10b981" : score < 60 ? "#f59e0b" : score < 80 ? "#f97316" : "#ef4444";
  const label = score < 30 ? "LOW" : score < 60 ? "MEDIUM" : score < 80 ? "HIGH" : "CRITICAL";
  const dash = 220;
  const filled = (score / 100) * dash;
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-36 h-20 overflow-hidden">
        <svg viewBox="0 0 120 70" className="w-full h-full">
          <path d="M10 60 A 50 50 0 0 1 110 60" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round"/>
          <path d="M10 60 A 50 50 0 0 1 110 60" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${(score/100)*157} 157`} style={{transition:'stroke-dasharray 1.2s cubic-bezier(0.34,1.56,0.64,1)',filter:`drop-shadow(0 0 6px ${color})`}} />
          <text x="60" y="58" textAnchor="middle" fill="white" fontSize="18" fontWeight="900">{score}</text>
          <text x="60" y="68" textAnchor="middle" fill={color} fontSize="7" fontWeight="700">{label}</text>
        </svg>
      </div>
      <div className="text-xs text-gray-500 mt-1">Risk Score / 100</div>
    </div>
  );
}

function EntityTag({ type, value }: { type: string; value: string }) {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    SSN: { bg:"rgba(239,68,68,0.15)", text:"#ef4444", border:"rgba(239,68,68,0.3)" },
    EMAIL: { bg:"rgba(59,130,246,0.15)", text:"#60a5fa", border:"rgba(59,130,246,0.3)" },
    EMAIL_ADDRESS: { bg:"rgba(59,130,246,0.15)", text:"#60a5fa", border:"rgba(59,130,246,0.3)" },
    PHONE: { bg:"rgba(245,158,11,0.15)", text:"#f59e0b", border:"rgba(245,158,11,0.3)" },
    PHONE_NUMBER: { bg:"rgba(245,158,11,0.15)", text:"#f59e0b", border:"rgba(245,158,11,0.3)" },
    PERSON: { bg:"rgba(139,92,246,0.15)", text:"#a78bfa", border:"rgba(139,92,246,0.3)" },
    CREDIT_CARD: { bg:"rgba(249,115,22,0.15)", text:"#fb923c", border:"rgba(249,115,22,0.3)" },
    FINANCIAL: { bg:"rgba(16,185,129,0.15)", text:"#34d399", border:"rgba(16,185,129,0.3)" },
    AADHAAR: { bg:"rgba(239,68,68,0.15)", text:"#f87171", border:"rgba(239,68,68,0.3)" },
    API_KEY: { bg:"rgba(220,38,38,0.15)", text:"#fca5a5", border:"rgba(220,38,38,0.3)" },
    SECRET: { bg:"rgba(220,38,38,0.15)", text:"#fca5a5", border:"rgba(220,38,38,0.3)" },
    EMPLOYEE_ID: { bg:"rgba(99,102,241,0.15)", text:"#a5b4fc", border:"rgba(99,102,241,0.3)" },
  };
  const safeType = (type || "UNKNOWN").toUpperCase();
  const style = colors[safeType] ?? { bg:"rgba(100,116,139,0.15)", text:"#94a3b8", border:"rgba(100,116,139,0.3)" };
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium"
      style={{background:style.bg, color:style.text, border:`1px solid ${style.border}`}}>
      <span className="font-bold uppercase text-xs opacity-70">{safeType.replace(/_/g," ")}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl overflow-hidden border border-blue-500/10" style={{background:'rgba(255,255,255,0.02)'}}>
      <div className="flex items-center gap-2 px-5 py-3 border-b border-blue-500/8" style={{background:'rgba(59,130,246,0.04)'}}>
        <span className="text-base">{icon}</span>
        <h3 className="text-sm font-bold text-gray-300">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function KV({ label, value, mono, highlight }: { label: string; value: React.ReactNode; mono?: boolean; highlight?: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="text-xs text-gray-500 font-medium uppercase tracking-wider w-36 flex-shrink-0 mt-0.5">{label}</span>
      <span className={`text-sm flex-1 ${mono?"font-mono text-xs":""} ${highlight?"font-bold":""}`} style={highlight?{color:highlight}:{color:'#e2e8f0'}}>{value}</span>
    </div>
  );
}

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [overriding, setOverriding] = useState<"APPROVE"|"BLOCK"|null>(null);
  const [overrideSuccess, setOverrideSuccess] = useState("");

  useEffect(() => {
    if (!id) return;
    fetch(`${BASE}/api/decisions/${id}`).then(r=>r.json()).then(d=>setData(d)).catch(()=>setData(null)).finally(()=>setLoading(false));
  }, [id]);

  const override = async (action: "APPROVE"|"BLOCK") => {
    setOverriding(action);
    try {
      await fetch(`${BASE}/api/decisions/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,reason:`Manual override by CISO → ${action}`})});
      setOverrideSuccess(`Decision overridden to ${action}`);
      const updated = await fetch(`${BASE}/api/decisions/${id}`).then(r=>r.json());
      setData(updated);
      setTimeout(()=>setOverrideSuccess(""),3000);
    } finally { setOverriding(null); }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center"><div className="w-12 h-12 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" /><p className="text-gray-500 text-sm">Loading receipt...</p></div>
    </div>
  );
  if (!data || (data as Record<string,unknown>).error) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center"><div className="text-4xl mb-4">🔍</div><p className="text-gray-400">Receipt not found</p><button onClick={()=>router.back()} className="mt-4 text-blue-400 text-sm hover:text-blue-300">← Go back</button></div>
    </div>
  );

  const dec = (data.decision as Record<string,unknown>) ?? {};
  const risk = (data.risk_assessment as Record<string,unknown>) ?? {};
  const user = (data.user as Record<string,unknown>) ?? {};
  const pa = (data.prompt_analysis as Record<string,unknown>) ?? {};
  const meta = (data.audit_metadata as Record<string,unknown>) ?? {};
  const rawEntities = (pa.detected_entities as { type?: string; entity_type?: string; value_preview?: string; text?: string; score?: number }[]) ?? [];
  const entities = rawEntities.map((e) => ({
    type: e.type ?? e.entity_type ?? "UNKNOWN",
    value: e.value_preview ?? e.text ?? "[REDACTED]",
  }));
  const policy = (data.policy_evaluation as Record<string,unknown>) ?? {};
  const matchedPolicies = (policy.matched_policies as {name:string;department:string;action:string;reason?:string}[]) ?? [];
  const originalPrompt = String((data as Record<string,unknown>).original_prompt ?? "");

  const action = String(dec.action ?? "");
  const score = Number(risk.overall_score ?? 0);
  const showOverride = score >= 80;
  const actionColor: Record<string, string> = { APPROVE:"#10b981", BLOCK:"#ef4444", REDACT:"#f59e0b", ESCALATE:"#f97316", TRANSFORM:"#8b5cf6" };
  const aColor = actionColor[action] ?? "#6b7280";

  return (
    <div className="max-w-4xl mx-auto animate-receipt-enter">
      {/* Back */}
      <button onClick={()=>router.back()} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-300 transition-colors mb-6 group">
        <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        Back to Decisions
      </button>

      {/* Override success */}
      {overrideSuccess && (
        <div className="mb-4 p-3 rounded-xl bg-green-500/10 border border-green-500/30 text-sm text-green-400 animate-slide-up">
          ✓ {overrideSuccess}
        </div>
      )}

      {/* Main receipt card */}
      <div className="receipt-card overflow-hidden">
        {/* Header stripe */}
        <div className="px-8 py-6 border-b border-blue-500/10 relative overflow-hidden"
          style={{background:`linear-gradient(135deg, ${aColor}12, transparent)`}}>
          <div className="absolute inset-0 opacity-5" style={{background:`radial-gradient(circle at top right, ${aColor}, transparent 60%)`}} />
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Decision Receipt</span>
                <span className="text-xs text-gray-600 font-mono">{String(data.request_id??id).slice(0,24)}...</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-3xl font-black tracking-tight" style={{color:aColor}}>{action}</span>
                <div>
                  <p className="text-sm text-white font-semibold">{String(user.name??"Unknown")}</p>
                  <p className="text-xs text-gray-400 capitalize">{String(user.department??"")} · {String(user.role??"")}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {data.timestamp ? format(new Date(String(data.timestamp)), "EEEE, MMMM d yyyy 'at' HH:mm:ss zzz") : "—"}
              </p>
            </div>
            <RiskGauge score={score} />
          </div>
        </div>

        <div className="p-8 space-y-6">
          {/* Decision Rationale — most prominent */}
          <div className="p-5 rounded-2xl border" style={{background:`${aColor}08`, borderColor:`${aColor}30`}}>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">{action==="APPROVE"?"✅":action==="BLOCK"?"🚫":action==="REDACT"?"🔏":action==="ESCALATE"?"⚠️":"🔄"}</span>
              <span className="text-sm font-bold text-white">Decision Rationale</span>
            </div>
            <p className="text-sm text-gray-300 leading-relaxed">
              {String(dec.rationale ?? pa.summary ?? "No rationale provided.")}
            </p>
            {data.override_reason && (
              <div className="mt-3 pt-3 border-t border-blue-500/10">
                <span className="text-xs text-yellow-400 font-semibold">⚡ Override applied: </span>
                <span className="text-xs text-gray-400">{String(data.override_reason)}</span>
              </div>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Detected Entities */}
            <Section title={`Detected Entities (${entities.length})`} icon="🔍">
              {entities.length === 0 ? (
                <p className="text-sm text-gray-500">No sensitive entities detected.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {entities.map((e, i) => (
                    <EntityTag key={i} type={e.type} value={e.value} />
                  ))}
                </div>
              )}
            </Section>

            {/* Risk Breakdown */}
            <Section title="Risk Assessment" icon="⚡">
              <div className="space-y-3">
                <KV label="Overall Score" value={`${score} / 100`} highlight={aColor} />
                <KV label="Risk Level" value={String(risk.risk_level ?? "—")} />
                {(risk.risk_factors as string[])?.length > 0 && (
                  <div>
                    <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">Risk Factors</span>
                    <ul className="mt-2 space-y-1">
                      {((risk.risk_factors as string[]) ?? []).map((f,i) => (
                        <li key={i} className="text-xs text-gray-400 flex items-start gap-2">
                          <span className="text-red-400 flex-shrink-0">•</span>{f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Section>
          </div>

          {/* Policies Matched */}
          <Section title={`Policies Matched (${matchedPolicies.length})`} icon="🛡">
            {matchedPolicies.length === 0 ? (
              <p className="text-sm text-gray-500">No policies triggered for this request.</p>
            ) : (
              <div className="space-y-3">
                {matchedPolicies.map((p, i) => (
                  <div key={i} className="flex items-start justify-between gap-4 p-3 rounded-xl glass">
                    <div>
                      <p className="text-sm font-semibold text-gray-300">{p.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5 capitalize">{p.department} department · {p.reason ?? "Policy rule matched"}</p>
                    </div>
                    <span className="text-xs font-bold px-2 py-1 rounded-lg flex-shrink-0" style={{background:`${actionColor[p.action]??'#6b7280'}20`,color:actionColor[p.action]??'#9ca3af',border:`1px solid ${actionColor[p.action]??'#374151'}40`}}>
                      {p.action}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Prompt info */}
          <Section title="Prompt Analysis" icon="📝">
            <div className="space-y-3">
              {originalPrompt && (
                <div>
                  <div className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-2">User prompt</div>
                  <div className="p-3 rounded-xl bg-white/3 border border-gray-700/30 text-xs text-gray-300 font-mono break-words whitespace-pre-wrap">
                    {originalPrompt}
                  </div>
                </div>
              )}
              <KV label="Entity Count" value={String(pa.entity_count ?? entities.length)} />
              <KV label="Model" value={String(meta.model ?? "—")} />
              <KV label="Processing" value={`${meta.processing_time_ms ?? "—"} ms`} />
              {pa.sanitized_prompt_preview && (
                <div>
                  <div className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-2">Sanitized Prompt (Sent to LLM)</div>
                  <div className="p-3 rounded-xl bg-white/3 border border-gray-700/30 text-xs text-gray-400 font-mono break-all">
                    {String(pa.sanitized_prompt_preview).slice(0,300)}
                  </div>
                </div>
              )}
            </div>
          </Section>

          {/* Audit metadata */}
          <Section title="Audit Metadata" icon="🔐">
            <div className="grid md:grid-cols-2 gap-3">
              <KV label="Receipt ID" value={String(data.receipt_id ?? id)} mono />
              <KV label="Request ID" value={String(data.request_id ?? id)} mono />
              <KV label="Timestamp" value={data.timestamp ? format(new Date(String(data.timestamp)), "yyyy-MM-dd HH:mm:ss") : "—"} mono />
              <KV label="Department" value={String(user.department ?? "—")} />
              <KV label="User" value={String(user.name ?? "—")} />
              <KV label="User Role" value={String(user.role ?? "—")} />
              <KV label="Policy Version" value={String(meta.policy_version ?? "1.0")} />
              <KV label="Engine" value="AEGIS v1.0 · Hybrid Detection" />
            </div>
          </Section>

          {/* Override actions — only for high risk (≥80) */}
          {showOverride && (
            <div className="border-t border-blue-500/8 pt-6">
              <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider">Human Override (risk ≥ 80)</h3>
              <div className="flex items-center gap-3 flex-wrap">
                <button onClick={()=>override("APPROVE")} disabled={overriding!==null}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-green-400 border border-green-500/30 hover:bg-green-500/10 disabled:opacity-40 transition-all">
                  {overriding==="APPROVE"?<svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>:"✓"}
                  Override → APPROVE
                </button>
                <button onClick={()=>override("BLOCK")} disabled={overriding!==null}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-red-400 border border-red-500/30 hover:bg-red-500/10 disabled:opacity-40 transition-all">
                  {overriding==="BLOCK"?<svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>:"🚫"}
                  Override → BLOCK
                </button>
                <span className="text-xs text-gray-600">Overrides are logged in the audit trail</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
