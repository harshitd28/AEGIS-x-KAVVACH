"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { API_BASE } from "@/lib/api";

function AegisLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="dl1" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60a5fa" /><stop offset="50%" stopColor="#818cf8" /><stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        <linearGradient id="dl2" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.5" /><stop offset="100%" stopColor="#0891b2" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" fill="url(#dl2)" />
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" stroke="url(#dl1)" strokeWidth="2" fill="none" />
      <path d="M16 24L21 29L32 18" stroke="url(#dl1)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const NAV_FULL = [
  { href:"/dashboard", label:"Overview", icon:<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>, exact:true },
  { href:"/dashboard/decisions", label:"Decisions", icon:<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg> },
  { href:"/dashboard/kavvach", label:"Kavvach Console", icon:<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 3l8 4v5c0 5-3.5 9-8 9s-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/></svg> },
  { href:"/dashboard/kavvach/logs", label:"Logs", icon:<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg> },
  { href:"/dashboard/policies", label:"Policies", icon:<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> },
];
const NAV_EMPLOYEE = [
  { href:"/dashboard/kavvach", label:"Kavvach", icon:<svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 3l8 4v5c0 5-3.5 9-8 9s-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/></svg> },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{user:string;role:string;email:string}|null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [backendOk, setBackendOk] = useState<boolean|null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const raw = localStorage.getItem("aegis_auth");
      if (!raw) { router.push("/login"); return; }
      try { setUser(JSON.parse(raw)); } catch { router.push("/login"); }
    }
  }, [router]);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`).then(r=>r.ok?setBackendOk(true):setBackendOk(false)).catch(()=>setBackendOk(false));
    const t = setInterval(()=>fetch(`${API_BASE}/api/health`).then(r=>setBackendOk(r.ok)).catch(()=>setBackendOk(false)),15000);
    return ()=>clearInterval(t);
  }, []);

  const logout = () => {
    if (typeof window !== "undefined") localStorage.removeItem("aegis_auth");
    router.push("/login");
  };

  const isActive = (href: string, exact?: boolean) => exact ? pathname === href : pathname.startsWith(href) && (href !== "/dashboard" || pathname === "/dashboard");
  const isEmployee = (user?.role || "").toLowerCase() === "employee";
  const navItems = isEmployee ? NAV_EMPLOYEE : NAV_FULL;

  useEffect(() => {
    if (user && isEmployee && pathname === "/dashboard") router.replace("/dashboard/kavvach");
    if (user && isEmployee && pathname === "/dashboard/kavvach/logs") router.replace("/dashboard/kavvach");
  }, [user, isEmployee, pathname, router]);

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center bg-[color:var(--aegis-bg)]">
      <div className="text-center"><div className="inline-block w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" /><p className="text-gray-500 text-sm">Loading AEGIS...</p></div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[color:var(--aegis-bg)] text-[color:var(--aegis-text)]">
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen flex flex-col transition-all duration-300 z-40 sidebar ${sidebarOpen ? "w-64" : "w-16"}`}
      >

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-[rgba(255,255,255,0.06)]/60 flex-shrink-0">
          <div className="flex-shrink-0"><AegisLogo size={28} /></div>
          {sidebarOpen && <span className="text-lg font-black tracking-tight text-[color:var(--aegis-text)]">AEGIS</span>}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive(item.href, item.exact) ? "nav-item-active" : ""} ${!sidebarOpen ? "justify-center px-2" : ""}`}
              title={!sidebarOpen ? item.label : undefined}>
              <span className="flex-shrink-0">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
              {sidebarOpen && isActive(item.href, item.exact) && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-500" />
              )}
            </Link>
          ))}
        </nav>

        {/* Status + User */}
        <div className="p-3 border-t border-[rgba(255,255,255,0.06)]/60 space-y-2 flex-shrink-0">
          {sidebarOpen && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium ${backendOk === null ? "text-gray-500" : backendOk ? "text-green-400 bg-green-500/10 border border-green-500/25" : "text-red-400 bg-red-500/10 border border-red-500/25"}`}>
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{background: backendOk===null?'#64748b':backendOk?'#10b981':'#ef4444', boxShadow: backendOk?'0 0 6px #10b981':'none'}} />
              <span>{backendOk===null?"Connecting...":backendOk?"Backend Connected":"Backend Offline"}</span>
            </div>
          )}
          <div className={`flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[rgba(255,255,255,0.04)] transition-colors ${!sidebarOpen?"justify-center":""}`}>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {user.user.charAt(0)}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-[color:var(--aegis-text)] truncate">{user.user}</div>
                <div className="text-xs text-[color:var(--aegis-text-muted)] truncate">{user.role}</div>
              </div>
            )}
          </div>
          <button onClick={logout}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/5 transition-all ${!sidebarOpen?"justify-center":""}`}>
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
            {sidebarOpen && "Sign Out"}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${sidebarOpen ? "ml-64" : "ml-16"}`}>
        {/* Topbar */}
        <header
          className="h-16 flex items-center justify-between px-6 border-b border-[rgba(255,255,255,0.06)]/60 flex-shrink-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(21,21,21,0.96) 0%, rgba(10,10,10,0.96) 100%)",
            backdropFilter: "blur(18px)",
          }}
        >
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[color:var(--aegis-text-muted)] hover:text-[color:var(--aegis-text)] hover:bg-[rgba(255,255,255,0.04)] transition-all icon-btn">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
            <div>
              <div className="text-sm font-semibold text-[color:var(--aegis-text)]">
                {navItems.find(n => isActive(n.href, (n as { exact?: boolean }).exact))?.label ?? "Dashboard"}
              </div>
              <div className="text-xs text-[color:var(--aegis-text-muted)]">AEGIS · AI Governance Console</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {backendOk !== null && (
              <div className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${backendOk ? "text-green-400 bg-green-500/10 border border-green-500/25" : "text-red-400 bg-red-500/10 border border-red-500/25"}`}>
                <span className="w-1.5 h-1.5 rounded-full" style={{background:backendOk?'#10b981':'#ef4444'}} />
                {backendOk ? "Live" : "Offline"}
              </div>
            )}
            <Link href="/" className="text-xs text-[color:var(--aegis-text-muted)] hover:text-[color:var(--aegis-text)] transition-colors px-3 py-1.5 rounded-lg hover:bg-[rgba(255,255,255,0.04)]">
              ← Home
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-6 bg-[color:var(--aegis-bg)]">
          {children}
        </main>
      </div>
    </div>
  );
}
