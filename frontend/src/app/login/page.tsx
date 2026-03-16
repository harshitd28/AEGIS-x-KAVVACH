"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

function useDarkMode() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("aegis_theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = saved ? saved === "dark" : prefersDark;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("aegis_theme", next ? "dark" : "light");
  };
  return { dark, toggle };
}

function AegisLogo({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id="lg2" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" fill="url(#lg2)" />
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" stroke="url(#lg1)" strokeWidth="2" fill="none" />
      <path d="M16 24L21 29L32 18" stroke="url(#lg1)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const USERS = [
  {
    email: "admin@aegis.ai",
    password: "AEGIS@2025",
    name: "Alex Admin",
    role: "Admin",
    department: "engineering",
  },
  {
    email: "ciso@company.com",
    password: "Shield@2025",
    name: "Chris CISO",
    role: "CISO",
    department: "security",
  },
  {
    email: "hr@company.com",
    password: "HR@demo2025",
    name: "Priya (HR)",
    role: "Employee",
    department: "hr",
  },
  {
    email: "finance@company.com",
    password: "Finance@demo2025",
    name: "Raj (Finance)",
    role: "Employee",
    department: "finance",
  },
  {
    email: "eng@company.com",
    password: "Eng@demo2025",
    name: "Sam (Engineering)",
    role: "Employee",
    department: "engineering",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { dark, toggle } = useDarkMode();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    await new Promise(r => setTimeout(r, 700));
    const user = USERS.find(u => u.email === email && u.password === password);
    if (user) {
      // Persist user for dashboard layout (aegis_auth) and legacy (aegis_user)
      const payload = {
        user: user.name,
        role: user.role,
        department: user.department,
        email: user.email,
        ts: Date.now(),
      };
      localStorage.setItem("aegis_auth", JSON.stringify(payload));
      localStorage.setItem("aegis_user", JSON.stringify(payload));
      router.push("/dashboard");
    } else {
      setError("Invalid credentials. Please check your email and password.");
      setLoading(false);
    }
  };

  const quickLogin = (u: typeof USERS[0]) => {
    setEmail(u.email);
    setPassword(u.password);
    setError("");
  };

  return (
    <div className="min-h-screen bg-hero-gradient flex items-center justify-center p-4 relative overflow-hidden">
      <div className="bg-animated-grid absolute inset-0 opacity-40 dark:opacity-20 pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-indigo-400/15 dark:bg-indigo-600/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-purple-400/10 dark:bg-purple-600/10 blur-3xl pointer-events-none" />

      {/* Dark mode toggle */}
      <button
        onClick={toggle}
        className="fixed top-4 right-4 w-9 h-9 rounded-xl flex items-center justify-center border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-400 bg-white dark:bg-gray-800/50 transition-all z-50"
      >
        {dark ? (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
          </svg>
        )}
      </button>

      <div className="relative z-10 w-full max-w-md animate-scale-in">
        {/* Back link */}
        <Link href="/" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-8 group">
          <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Back to home
        </Link>

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white dark:bg-white/5 backdrop-blur border border-indigo-200 dark:border-indigo-500/20 mb-4 animate-float shadow-lg dark:shadow-none">
            <AegisLogo size={48} />
          </div>
          <h1 className="text-3xl font-black gradient-text mb-2">AEGIS</h1>
          <p className="text-sm text-gray-500">AI Governance Proxy Hub</p>
        </div>

        {/* Card */}
        <div className="receipt-card p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Welcome back</h2>
            <p className="text-sm text-gray-500 mt-1">Sign in to access the governance console</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-sm text-red-600 dark:text-red-400 animate-slide-up">
              <span className="font-medium">⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block mb-2 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="admin@aegis.ai"
                className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-400/30 transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 block mb-2 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••"
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-400/30 transition-all"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                  {showPwd
                    ? <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><path d="M1 1l22 22"/></svg>
                    : <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </>
              ) : "Sign In →"}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-white/5">
            <p className="text-xs text-gray-500 mb-3 font-semibold uppercase tracking-wider">Demo Credentials</p>
            <div className="space-y-2">
              {USERS.map(u => (
                <button
                  key={u.email}
                  onClick={() => quickLogin(u)}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-white/3 border border-gray-200 dark:border-white/5 hover:border-indigo-300 dark:hover:border-indigo-500/30 hover:bg-indigo-50 dark:hover:bg-indigo-500/5 transition-all text-left group"
                >
                  <div>
                    <div className="text-sm font-semibold text-gray-800 dark:text-gray-300">{u.name}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                    <div className="text-xs text-gray-400 mt-0.5 font-mono">{u.password}</div>
                  </div>
                  <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
                    {u.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Enterprise AI Governance Platform · © 2026 AEGIS Technologies
        </p>
      </div>
    </div>
  );
}
