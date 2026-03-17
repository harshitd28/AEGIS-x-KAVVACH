"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { formatDistanceToNow } from "date-fns";

import { API_BASE } from "@/lib/api";
const BASE = API_BASE;
const DECISION_COLORS: Record<string, string> = { APPROVE:"#10b981", REDACT:"#f59e0b", BLOCK:"#ef4444", ESCALATE:"#f97316", TRANSFORM:"#8b5cf6" };

function StatCard({ title, value, sub, icon, color, href, delta }: { title:string; value:string|number; sub?:string; icon:React.ReactNode; color:string; href:string; delta?:string }) {
  return (
    <Link href={href}>
      <div className="card p-5 cursor-pointer group relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ background: `linear-gradient(135deg, ${color}22, transparent)` }}
        />
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[color:var(--aegis-text-muted)] uppercase tracking-wider">
              {title}
            </span>
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: `${color}26`, color }}
            >
              {icon}
            </span>
          </div>
          <div className="text-3xl font-black text-white stat-number mb-1">{value}</div>
          {sub && <div className="text-xs text-[color:var(--aegis-text-muted)]">{sub}</div>}
          {delta && <div className="text-xs text-green-400 mt-1 font-medium metric-badge inline-flex px-2 py-0.5">
            {delta}
          </div>}
        </div>
      </div>
    </Link>
  );
}

function ActionBadge({ action }: { action: string }) {
  const cls: Record<string, string> = { APPROVE:"badge-approve", BLOCK:"badge-block", REDACT:"badge-redact", ESCALATE:"badge-escalate", TRANSFORM:"badge-transform" };
  return <span className={`px-2 py-0.5 rounded text-xs font-bold ${cls[action] ?? "text-gray-400"}`}>{action}</span>;
}

function RiskBar({ score }: { score: number }) {
  const color = score < 30 ? "#10b981" : score < 60 ? "#f59e0b" : score < 80 ? "#f97316" : "#ef4444";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{width:`${score}%`, background:color}} />
      </div>
      <span className="text-xs font-bold w-8 text-right" style={{color}}>{score}</span>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Record<string,unknown>|null>(null);
  const [recent, setRecent] = useState<Record<string,unknown>[]>([]);
  const [timeline, setTimeline] = useState<{date:string;count:number;avg_risk:number}[]>([]);
  const [heatmap, setHeatmap] = useState<{department:string;risk_category:string;count:number}[]>([]);
  const [loading, setLoading] = useState(true);
  const [overriding, setOverriding] = useState<string|null>(null);

  const load = useCallback(async () => {
    try {
      const [s, r, t, h] = await Promise.all([
        fetch(`${BASE}/api/dashboard/stats`).then(r=>r.json()),
        fetch(`${BASE}/api/dashboard/recent?limit=12`).then(r=>r.json()),
        fetch(`${BASE}/api/dashboard/timeline?days=7`).then(r=>r.json()),
        fetch(`${BASE}/api/dashboard/heatmap`).then(r=>r.json()),
      ]);
      setStats(s); setRecent(Array.isArray(r)?r:[]); setTimeline(Array.isArray(t)?t:[]);
      setHeatmap(Array.isArray(h)?h:[]);
    } catch { /* backend might be offline */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 8000); return ()=>clearInterval(t); }, [load]);

  const override = async (id: string, action: "APPROVE"|"BLOCK") => {
    setOverriding(id);
    try { await fetch(`${BASE}/api/decisions/${id}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify({action,reason:`Manual override → ${action}`}) }); await load(); }
    finally { setOverriding(null); }
  };

  const dist = (stats?.decision_distribution as Record<string,number>) ?? {};
  const riskDist = (stats?.risk_level_distribution as Record<string,number>) ?? {};
  const blocked = (dist.BLOCK??0)+(dist.ESCALATE??0);
  const redacted = (dist.REDACT??0)+(dist.TRANSFORM??0);
  const total = (stats?.total_requests as number) ?? 0;
  const avgRisk = (stats?.avg_risk_score as number) ?? 0;

  const pieData = Object.entries(dist).filter(([,v])=>Number(v)>0).map(([name,value])=>({name,value:Number(value)}));
  const riskData = ["NONE","LOW","MEDIUM","HIGH","CRITICAL"].map(n=>({name:n,count:riskDist[n]??0}));

  const depts = ["hr","finance","engineering","sales","legal","marketing"];
  const deptStats = (stats?.department_stats as Record<string,{total:number;avg_risk:number;blocked?:number}>) ?? {};

  if (loading) return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1,2,3,4].map(i=><div key={i} className="card p-5 h-28 animate-shimmer" />)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Security Overview</h1>
          <p className="text-sm text-[color:var(--aegis-text-muted)] mt-0.5">
            Real-time AI governance monitoring
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="live-indicator" />
          <span className="text-xs text-green-400 font-medium">Live</span>
          <span className="text-xs text-[color:var(--aegis-text-muted)] ml-2">
            Auto-refreshes every 8s
          </span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Scanned" value={total.toLocaleString()} sub="All time prompts" href="/dashboard/decisions"
          icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>}
          color="#3b82f6" delta="↑ Active session" />
        <StatCard title="Threats Blocked" value={blocked.toLocaleString()} sub="BLOCK + ESCALATE" href="/dashboard/decisions?action=BLOCK"
          icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>}
          color="#ef4444" />
        <StatCard title="Data Redacted" value={redacted.toLocaleString()} sub="PII masked & forwarded" href="/dashboard/decisions?action=REDACT"
          icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>}
          color="#f59e0b" />
        <StatCard title="Avg Risk Score" value={`${avgRisk.toFixed(1)}/100`} sub="Composite risk index" href="/dashboard/decisions"
          icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>}
          color={avgRisk>70?"#ef4444":avgRisk>40?"#f59e0b":"#10b981"} />
      </div>

      {/* Charts row */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Risk Distribution</h3>
              <p className="text-xs text-[color:var(--aegis-text-muted)]">By severity level</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={riskData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.08)" />
              <XAxis dataKey="name" stroke="#4b5563" fontSize={11} tick={{fill:'#6b7280'}} />
              <YAxis stroke="#4b5563" fontSize={11} tick={{fill:'#6b7280'}} />
              <Tooltip contentStyle={{background:"#0d1425",border:"1px solid rgba(59,130,246,0.2)",borderRadius:"12px",color:"#e2e8f0",fontSize:"12px"}} cursor={{fill:'rgba(59,130,246,0.05)'}} />
              <Bar dataKey="count" radius={[6,6,0,0]}>
                {riskData.map((e,i)=>{
                  const colors=["#10b981","#3b82f6","#f59e0b","#f97316","#ef4444"];
                  return <Cell key={i} fill={colors[i]} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">Decision Breakdown</h3>
            <p className="text-xs text-[color:var(--aegis-text-muted)]">Governance actions taken</p>
          </div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3}
                  label={({name,percent})=>`${name} ${((percent??0)*100).toFixed(0)}%`} labelLine={{stroke:"#374151",strokeWidth:1}}>
                  {pieData.map((e,i)=><Cell key={i} fill={DECISION_COLORS[e.name]??"#6b7280"} />)}
                </Pie>
                <Tooltip contentStyle={{background:"#0d1425",border:"1px solid rgba(59,130,246,0.2)",borderRadius:"12px",color:"#e2e8f0",fontSize:"12px"}} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-gray-600 text-sm">No decisions yet — send a prompt to get started</div>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div><h3 className="text-sm font-bold text-white">7-Day Activity</h3><p className="text-xs text-gray-500">Daily prompt volume</p></div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={timeline}>
            <defs>
              <linearGradient id="tl-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(59,130,246,0.08)" />
            <XAxis dataKey="date" stroke="#4b5563" fontSize={11} tick={{fill:'#6b7280'}} />
            <YAxis stroke="#4b5563" fontSize={11} tick={{fill:'#6b7280'}} />
            <Tooltip contentStyle={{background:"#0d1425",border:"1px solid rgba(59,130,246,0.2)",borderRadius:"12px",color:"#e2e8f0",fontSize:"12px"}} />
            <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="url(#tl-grad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Department overview (live from stats) */}
      {Object.keys(deptStats).length > 0 && (
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">By Department</h3>
            <p className="text-xs text-[color:var(--aegis-text-muted)]">Live request counts and risk by department</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {Object.entries(deptStats).map(([dept, d]) => (
              <Link key={dept} href={`/dashboard/decisions?department=${encodeURIComponent(dept)}`}
                className="px-4 py-2.5 rounded-xl border border-blue-500/15 hover:border-blue-500/30 bg-white/5 transition-all min-w-[120px]">
                <div className="text-lg font-bold text-white">{Number(d?.total) ?? 0}</div>
                <div className="text-xs text-gray-500 capitalize">{dept}</div>
                <div className="text-xs text-gray-400 mt-0.5">avg risk {Number(d?.avg_risk ?? 0).toFixed(0)} · blocked {Number(d?.blocked) ?? 0}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Department heatmap + Live feed */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Heatmap */}
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-white">Dept × Risk Heatmap</h3>
            <p className="text-xs text-[color:var(--aegis-text-muted)]">Entity types by department (live). Click cell to filter decisions</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-blue-500/10">
                <th className="pb-2 text-left text-gray-500 font-medium">Dept</th>
                {["PII","FINANCIAL","EMAIL","PERSON"].map(c=><th key={c} className="pb-2 text-center text-gray-500 font-medium">{c}</th>)}
              </tr></thead>
              <tbody>
                {depts.map(dept=>(
                  <tr key={dept} className="border-b border-blue-500/5">
                    <td className="py-2 pr-4 font-semibold capitalize text-gray-400">{dept}</td>
                    {["PII","FINANCIAL","EMAIL","PERSON"].map(cat=>{
                      const cell = heatmap.find(c=>c.department===dept&&(c.risk_category===cat||(cat==="PII"&&c.risk_category!=="FINANCIAL"&&c.risk_category!=="EMAIL"&&c.risk_category!=="PERSON")));
                      const v = cell?.count??0;
                      const intensity = Math.min(1, v/15);
                      return (
                        <td key={cat} className="py-2 text-center">
                          <Link href={v>0?`/dashboard/decisions?department=${dept}&entity_type=${cat}`:"#"}>
                            <span className="inline-block rounded-lg px-2 py-1 text-xs font-bold min-w-[32px] transition-all hover:scale-110"
                              style={{background:v>0?`rgba(239,68,68,${0.1+intensity*0.7})`:'rgba(255,255,255,0.03)',color:v>0?`rgba(255,${100-intensity*80},${100-intensity*80},1)`:'#374151'}}>
                              {v}
                            </span>
                          </Link>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live feed */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div><h3 className="text-sm font-bold text-white">Live Decision Feed</h3><p className="text-xs text-gray-500">Click any row for full receipt</p></div>
            <div className="flex items-center gap-1.5"><span className="live-indicator" /><span className="text-xs text-green-400">Live</span></div>
          </div>
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {recent.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-3xl mb-3">🛡</div>
                <p className="text-sm text-gray-500">No decisions yet.</p>
                <p className="text-xs text-gray-600 mt-1">Send a prompt through the sandbox to see live data.</p>
                <Link href="/dashboard/test" className="mt-3 inline-block text-xs text-blue-400 hover:text-blue-300 transition-colors">
                  Open Prompt Sandbox →
                </Link>
              </div>
            ) : recent.map((d, i) => (
              <div key={String(d.id)} className="rounded-xl border border-blue-500/8 overflow-hidden hover:border-blue-500/20 transition-all group">
                <Link href={`/dashboard/receipt/${d.id}`} className="block p-3 hover:bg-blue-500/3 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <ActionBadge action={String(d.decision_action)} />
                        <span className="text-xs text-gray-500 capitalize">{String(d.department)}</span>
                        <span className="text-xs text-gray-600">·</span>
                        <span className="text-xs text-gray-600">{d.timestamp ? formatDistanceToNow(new Date(String(d.timestamp)),{addSuffix:true}) : "—"}</span>
                      </div>
                      <p className="text-xs text-gray-400 truncate mb-1.5">{String(d.prompt_preview || "—")}</p>
                      <RiskBar score={Number(d.risk_score)??0} />
                    </div>
                  </div>
                </Link>
                {(Number(d.risk_score) ?? 0) >= 80 && (
                  <div className="flex items-center gap-2 px-3 py-2 border-t border-blue-500/5 bg-black/20">
                    {d.override_reason ? (
                      <span className="text-xs text-gray-500">Overridden</span>
                    ) : (
                      <>
                        <span className="text-xs text-gray-600 mr-1">Override (risk ≥ 80):</span>
                        <button onClick={()=>override(String(d.id),"APPROVE")} disabled={overriding===String(d.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-green-400 border border-green-500/25 hover:bg-green-500/10 disabled:opacity-40 transition-all">
                          {overriding===String(d.id)?<svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>:"✓"} Approve
                        </button>
                        <button onClick={()=>override(String(d.id),"BLOCK")} disabled={overriding===String(d.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-400 border border-red-500/25 hover:bg-red-500/10 disabled:opacity-40 transition-all">
                          ✕ Block
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-blue-500/8">
            <Link href="/dashboard/decisions" className="text-xs text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
              View all decisions →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
