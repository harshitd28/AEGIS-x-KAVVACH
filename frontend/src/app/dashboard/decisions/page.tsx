"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";

import { API_BASE } from "@/lib/api";
const BASE = API_BASE;
type Decision = { id:string; timestamp:string; user_name:string; department:string; decision_action:string; rationale?:string; override_reason?:string; risk_score:number; risk_level:string; entity_count:number; processing_time_ms:number; prompt_preview:string; };

function ActionBadge({ action }: { action: string }) {
  const styles: Record<string,string> = { APPROVE:"badge-approve", BLOCK:"badge-block", REDACT:"badge-redact", ESCALATE:"badge-escalate", TRANSFORM:"badge-transform" };
  return <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${styles[action]??""}`}>{action}</span>;
}
function RiskBadge({ level, score }: { level: string; score: number }) {
  const c: Record<string,string> = { NONE:"text-gray-400 border-gray-700", LOW:"text-green-400 border-green-500/30", MEDIUM:"text-yellow-400 border-yellow-500/30", HIGH:"text-orange-400 border-orange-500/30", CRITICAL:"text-red-400 border-red-500/30" };
  return <span className={`px-2 py-0.5 rounded text-xs font-bold border ${c[level]??""}`}>{score.toFixed(0)}</span>;
}

export default function DecisionsPage() {
  const sp = useSearchParams();
  const [list, setList] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);
  const [dept, setDept] = useState(sp?.get("department")||"All");
  const [action, setAction] = useState(sp?.get("action")||"All");
  const [risk, setRisk] = useState("All");
  const [search, setSearch] = useState("");
  const [overriding, setOverriding] = useState<string|null>(null);

  const fetchList = () => {
    const params = new URLSearchParams();
    if (dept!=="All") params.set("department",dept);
    if (action!=="All") params.set("action",action);
    if (risk!=="All") params.set("risk_level",risk);
    params.set("limit","100");
    fetch(`${BASE}/api/decisions?${params}`).then(r=>r.json()).then(d=>setList(Array.isArray(d)?d:[])).catch(()=>setList([])).finally(()=>setLoading(false));
  };

  useEffect(()=>{ setDept(sp?.get("department")||"All"); setAction(sp?.get("action")||"All"); },[sp]);
  useEffect(()=>{ setLoading(true); fetchList(); const t=setInterval(fetchList,10000); return()=>clearInterval(t); },[dept,action,risk]);

  const override = async (id: string, a: "APPROVE"|"BLOCK") => {
    setOverriding(id);
    try { await fetch(`${BASE}/api/decisions/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:a,reason:`Manual override → ${a}`})}); fetchList(); }
    finally { setOverriding(null); }
  };

  const filtered = list.filter(d => !search || d.prompt_preview?.toLowerCase().includes(search.toLowerCase()) || d.user_name?.toLowerCase().includes(search.toLowerCase()) || d.department?.toLowerCase().includes(search.toLowerCase()));

  const DEPTS = ["All","hr","finance","engineering","sales","legal","marketing"];
  const ACTIONS = ["All","APPROVE","REDACT","BLOCK","ESCALATE","TRANSFORM"];
  const RISKS = ["All","NONE","LOW","MEDIUM","HIGH","CRITICAL"];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-black text-white">Decisions</h1><p className="text-sm text-gray-500 mt-0.5">Complete governance audit trail — {filtered.length.toLocaleString()} records</p></div>
        <div className="flex items-center gap-1.5"><span className="live-indicator" /><span className="text-xs text-green-400">Live</span></div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 p-4 glass rounded-2xl border border-blue-500/10">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search prompts, users, departments..."
          className="flex-1 min-w-[200px] px-4 py-2 rounded-xl bg-white/5 border border-gray-700/50 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all" />
        {[{label:"Dept",val:dept,set:setDept,opts:DEPTS},{label:"Action",val:action,set:setAction,opts:ACTIONS},{label:"Risk",val:risk,set:setRisk,opts:RISKS}].map(f=>(
          <select key={f.label} value={f.val} onChange={e=>f.set(e.target.value)}
            className="px-4 py-2 rounded-xl bg-white/5 border border-gray-700/50 text-sm text-gray-300 focus:outline-none focus:border-blue-500/50 transition-all cursor-pointer">
            {f.opts.map(o=><option key={o} value={o} className="bg-[#0d1425]">{o==="All"?`All ${f.label}s`:o}</option>)}
          </select>
        ))}
        {(dept!=="All"||action!=="All"||risk!=="All"||search) && (
          <button onClick={()=>{setDept("All");setAction("All");setRisk("All");setSearch("");}} className="px-4 py-2 rounded-xl text-sm text-gray-400 border border-gray-700/50 hover:border-gray-600 hover:text-gray-200 transition-all">
            Clear ✕
          </button>
        )}
      </div>

      {/* Table */}
      <div className="receipt-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-blue-500/10">
                {["Time","User","Dept","Prompt Preview","Action","Risk","Entities","Receipt","Override"].map(h=>(
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/5">
              {loading ? [...Array(8)].map((_,i)=>(
                <tr key={i}><td colSpan={9} className="px-4 py-3"><div className="h-4 rounded animate-shimmer bg-gray-800" /></td></tr>
              )) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-16 text-center">
                  <div className="text-3xl mb-3">🔍</div>
                  <p className="text-sm text-gray-500">No decisions found.</p>
                  <Link href="/dashboard/test" className="text-xs text-blue-400 hover:text-blue-300 mt-2 inline-block">Try the Prompt Sandbox →</Link>
                </td></tr>
              ) : filtered.map(d=>(
                <tr key={d.id} className="decision-row group">
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                    {d.timestamp ? format(new Date(d.timestamp), "MMM dd HH:mm:ss") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-semibold text-gray-300">{d.user_name||"—"}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs capitalize text-gray-400 px-2 py-0.5 rounded bg-white/5 border border-gray-700/30">{d.department||"—"}</span>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="text-xs text-gray-400 truncate" title={d.prompt_preview}>{d.prompt_preview||"—"}</p>
                    {(d.override_reason||d.rationale) && (
                      <p className="text-xs text-gray-600 mt-0.5 truncate">{d.override_reason||d.rationale}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap"><ActionBadge action={d.decision_action} /></td>
                  <td className="px-4 py-3 whitespace-nowrap"><RiskBadge level={d.risk_level} score={d.risk_score??0} /></td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-xs font-bold text-gray-400">{d.entity_count??0}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/receipt/${d.id}`}
                      className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
                      View
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {(Number(d.risk_score) ?? 0) >= 80 ? (
                      d.override_reason ? (
                        <span className="text-xs text-gray-500">Overridden</span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button onClick={()=>override(d.id,"APPROVE")} disabled={overriding===d.id}
                            className="px-2 py-1 rounded-lg text-xs font-bold text-green-400 border border-green-500/25 hover:bg-green-500/10 disabled:opacity-40 transition-all"
                            title="Override → Approve">
                            ✓
                          </button>
                          <button onClick={()=>override(d.id,"BLOCK")} disabled={overriding===d.id}
                            className="px-2 py-1 rounded-lg text-xs font-bold text-red-400 border border-red-500/25 hover:bg-red-500/10 disabled:opacity-40 transition-all"
                            title="Override → Block">
                            ✕
                          </button>
                        </div>
                      )
                    ) : (
                      <span className="text-xs text-gray-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
