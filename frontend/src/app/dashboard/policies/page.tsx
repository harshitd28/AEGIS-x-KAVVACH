"use client";
import { useEffect, useState } from "react";

const BASE = "http://localhost:8000";

type Policy = { id:string; name:string; department:string; description:string; action:string; severity:string; active:boolean; rules?:unknown[] };

const ACTION_COLOR: Record<string,{bg:string;text:string;border:string}> = {
  BLOCK:{bg:"rgba(239,68,68,0.1)",text:"#ef4444",border:"rgba(239,68,68,0.25)"},
  REDACT:{bg:"rgba(245,158,11,0.1)",text:"#f59e0b",border:"rgba(245,158,11,0.25)"},
  APPROVE:{bg:"rgba(16,185,129,0.1)",text:"#10b981",border:"rgba(16,185,129,0.25)"},
  ESCALATE:{bg:"rgba(249,115,22,0.1)",text:"#f97316",border:"rgba(249,115,22,0.25)"},
  TRANSFORM:{bg:"rgba(139,92,246,0.1)",text:"#8b5cf6",border:"rgba(139,92,246,0.25)"},
};
const SEV_COLOR: Record<string,string> = { CRITICAL:"#ef4444", HIGH:"#f97316", MEDIUM:"#f59e0b", LOW:"#10b981", INFO:"#3b82f6" };

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Policy|null>(null);
  const [deptFilter, setDeptFilter] = useState("All");

  useEffect(() => {
    fetch(`${BASE}/api/policies`).then(r=>r.json()).then(d=>{
      const arr = Array.isArray(d)?d:Object.values(d).flat();
      setPolicies(arr as Policy[]);
    }).catch(()=>setPolicies([])).finally(()=>setLoading(false));
  }, []);

  const depts = ["All",...new Set(policies.map(p=>p.department))].filter(Boolean);
  const filtered = deptFilter==="All"?policies:policies.filter(p=>p.department===deptFilter);
  const active = policies.filter(p=>p.active).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-black text-white">Policy Engine</h1><p className="text-sm text-gray-500 mt-0.5">{policies.length} policies across {depts.length-1} departments</p></div>
        <div className="flex gap-3">
          <div className="text-center px-4 py-2 glass rounded-xl border border-green-500/20">
            <div className="text-lg font-black text-green-400">{active}</div>
            <div className="text-xs text-gray-500">Active</div>
          </div>
          <div className="text-center px-4 py-2 glass rounded-xl border border-gray-700/50">
            <div className="text-lg font-black text-gray-300">{policies.length-active}</div>
            <div className="text-xs text-gray-500">Inactive</div>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {depts.map(d=>(
          <button key={d} onClick={()=>setDeptFilter(d)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${deptFilter===d?"bg-blue-600/20 text-blue-400 border border-blue-500/30":"text-gray-500 border border-gray-700/50 hover:border-gray-600 hover:text-gray-300"}`}>
            {d}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {loading ? [...Array(6)].map((_,i)=><div key={i} className="stat-card h-36 animate-shimmer" />)
        : filtered.length===0 ? (
          <div className="col-span-2 text-center py-16 text-gray-500">No policies found.</div>
        ) : filtered.map(p=>{
          const ac = ACTION_COLOR[p.action]??{bg:"rgba(100,116,139,0.1)",text:"#94a3b8",border:"rgba(100,116,139,0.25)"};
          const sc = SEV_COLOR[p.severity]??"#6b7280";
          return (
            <div key={p.id} onClick={()=>setSelected(p)}
              className="stat-card p-5 cursor-pointer hover:-translate-y-1 transition-all duration-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{background:sc}} />
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-white text-sm truncate">{p.name}</h3>
                  <p className="text-xs text-gray-500 capitalize mt-0.5">{p.department} department</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${p.active?"bg-green-400":"bg-gray-600"}`} />
                  <span className="text-xs px-2 py-0.5 rounded-lg font-bold" style={{background:ac.bg,color:ac.text,border:`1px solid ${ac.border}`}}>{p.action}</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">{p.description}</p>
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-800/50">
                <span className="text-xs font-semibold" style={{color:sc}}>⬆ {p.severity}</span>
                <span className="text-xs text-gray-600">{Array.isArray(p.rules)?p.rules.length:0} rules</span>
                <span className="text-xs text-gray-600 ml-auto">{p.active?"Active":"Inactive"}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6" onClick={()=>setSelected(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative receipt-card max-w-2xl w-full p-8 animate-scale-in" onClick={e=>e.stopPropagation()}>
            <button onClick={()=>setSelected(null)} className="absolute top-4 right-4 w-8 h-8 rounded-xl text-gray-500 hover:text-gray-300 hover:bg-white/5 flex items-center justify-center transition-all">✕</button>
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-xl font-black text-white">{selected.name}</h2>
                <span className="text-xs px-2 py-0.5 rounded-lg font-bold" style={{...(() => { const ac=ACTION_COLOR[selected.action]; return {background:ac?.bg,color:ac?.text,border:`1px solid ${ac?.border}`}; })()}}>{selected.action}</span>
              </div>
              <p className="text-xs text-gray-500 capitalize">{selected.department} · {selected.severity} severity · {selected.active?"Active":"Inactive"}</p>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-6">{selected.description}</p>
            {Array.isArray(selected.rules) && selected.rules.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Rules ({selected.rules.length})</h3>
                <div className="space-y-2">
                  {selected.rules.map((r, i) => (
                    <div key={i} className="p-3 glass rounded-xl text-xs text-gray-400 font-mono">
                      {typeof r === "object" ? JSON.stringify(r, null, 2) : String(r)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
