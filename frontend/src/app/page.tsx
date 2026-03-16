"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";

// ─── Dark Mode Hook ───────────────────────────────────────────────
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

// ─── Logo ─────────────────────────────────────────────────────────
function AegisLogo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="sg1" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id="sg2" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" fill="url(#sg2)" />
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" stroke="url(#sg1)" strokeWidth="2" fill="none" />
      <path d="M16 24L21 29L32 18" stroke="url(#sg1)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Moon/Sun Icon ────────────────────────────────────────────────
function DarkModeToggle({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  return (
    <button
      onClick={toggle}
      className="w-9 h-9 rounded-xl flex items-center justify-center transition-all border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-400 hover:text-indigo-500 dark:hover:border-indigo-400 dark:hover:text-indigo-400 bg-white dark:bg-gray-800/50"
      aria-label="Toggle dark mode"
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
  );
}

// ─── Navbar ───────────────────────────────────────────────────────
function NavBar({ dark, toggle }: { dark: boolean; toggle: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled
        ? "bg-white/90 dark:bg-[#0A0A0F]/90 backdrop-blur-xl shadow-sm shadow-black/5 dark:shadow-black/40 border-b border-gray-200/50 dark:border-white/5"
        : ""
    }`}>
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => go("home")}>
          <AegisLogo size={32} />
          <span className="text-lg font-black gradient-text tracking-tight">AEGIS</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          {[["home","Home"],["about","About"],["contact","Contact"]].map(([id,l]) => (
            <button key={id} onClick={() => go(id)}
              className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <DarkModeToggle dark={dark} toggle={toggle} />
          <Link href="/dashboard"
            className="px-5 py-2 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 hover:opacity-90 transition-all shadow-lg shadow-indigo-500/25">
            Launch Dashboard →
          </Link>
        </div>
      </div>
    </nav>
  );
}

// ─── Animated Counter ─────────────────────────────────────────────
function Counter({ end, suffix = "", duration = 2000 }: { end: number; suffix?: string; duration?: number }) {
  const [val, setVal] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.floor(eased * end));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [end, duration]);
  return <>{val.toLocaleString()}{suffix}</>;
}

// ─── Hero Section ─────────────────────────────────────────────────
function HeroSection() {
  const events = [
    { a: "BLOCK", d: "Finance", m: "SSN detected in prompt", c: "#ef4444" },
    { a: "REDACT", d: "HR", m: "PII masked → forwarded safely", c: "#6366f1" },
    { a: "APPROVE", d: "Engineering", m: "Code review — safe to proceed", c: "#10b981" },
    { a: "ESCALATE", d: "Legal", m: "Sensitive contract data flagged", c: "#f97316" },
    { a: "BLOCK", d: "Sales", m: "Customer PII exfiltration attempt", c: "#ef4444" },
  ];
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % events.length), 2500);
    return () => clearInterval(t);
  }, []);

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center bg-hero-gradient pt-20">
      <div className="bg-animated-grid absolute inset-0 opacity-100 dark:opacity-30 pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-indigo-400/10 dark:bg-indigo-600/8 blur-3xl animate-float-slow pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full bg-purple-400/10 dark:bg-purple-600/8 blur-3xl animate-float pointer-events-none" style={{ animationDelay: "2s" }} />

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 dark:bg-white/5 backdrop-blur border border-indigo-200 dark:border-indigo-500/20 text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-8 shadow-sm">
              <span className="live-indicator w-2 h-2" />
              <span>LIVE · Enterprise AI Governance Platform</span>
            </div>

            <h1 className="text-5xl lg:text-6xl font-black leading-tight mb-6 animate-slide-up">
              <span className="text-gray-900 dark:text-white">Enterprise AI</span><br />
              <span className="gradient-text">Governance.</span><br />
              <span className="text-gray-900 dark:text-white">Finally</span>{" "}
              <span className="gradient-text-green">Solved.</span>
            </h1>

            <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed mb-8 animate-slide-up delay-200">
              Every LLM prompt. <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Detected.</span>{" "}
              <span className="text-purple-600 dark:text-purple-400 font-semibold">Scored.</span>{" "}
              <span className="text-blue-600 dark:text-blue-400 font-semibold">Governed.</span>{" "}
              <span className="text-gray-900 dark:text-white font-semibold">Explained.</span>
            </p>

            <div className="flex flex-wrap gap-4 mb-12 animate-slide-up delay-300">
              <Link href="/dashboard"
                className="group px-7 py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 hover:opacity-90 transition-all shadow-xl shadow-indigo-500/30 flex items-center gap-2">
                Open Dashboard
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
              <button
                onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })}
                className="px-7 py-3.5 rounded-xl font-semibold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 hover:border-indigo-400 dark:hover:border-gray-500 hover:text-indigo-600 dark:hover:text-white transition-all bg-white/50 dark:bg-transparent">
                See How It Works
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 animate-slide-up delay-400">
              {[
                { label: "Prompts Governed", end: 2400000, suffix: "+", prefix: "", color: "text-indigo-600 dark:text-indigo-400" },
                { label: "Detection Accuracy", end: 99, suffix: ".7%", prefix: "", color: "text-emerald-600 dark:text-emerald-400" },
                { label: "Latency", end: 100, suffix: "ms", prefix: "<", color: "text-blue-600 dark:text-blue-400" },
              ].map(s => (
                <div key={s.label} className="receipt-card p-4 text-center">
                  <div className={`text-2xl font-black stat-number ${s.color}`}>
                    {s.prefix}<Counter end={s.end} suffix={s.suffix} />
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Feed Mockup */}
          <div className="animate-slide-in-right delay-300 relative">
            <div className="receipt-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200/60 dark:border-white/5 pb-4">
                <div className="flex items-center gap-2">
                  <AegisLogo size={22} />
                  <span className="text-sm font-bold text-gray-800 dark:text-gray-300">AEGIS Console</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="live-indicator" />
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">LIVE</span>
                </div>
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Live Decision Feed</div>
              {events.map((e, i) => (
                <div key={i}
                  className="flex items-center justify-between p-3 rounded-xl border transition-all duration-500"
                  style={{
                    borderColor: i === idx ? `${e.c}40` : "rgba(0,0,0,0.06)",
                    background: i === idx ? `${e.c}08` : "transparent",
                    opacity: i === idx ? 1 : 0.5,
                    transform: `scale(${i === idx ? 1 : 0.97})`,
                  }}>
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded text-xs font-bold" style={{ background: `${e.c}20`, color: e.c, border: `1px solid ${e.c}40` }}>
                      {e.a}
                    </span>
                    <span className="text-xs text-gray-600 dark:text-gray-400 font-medium">{e.d}</span>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-500">{e.m}</span>
                </div>
              ))}
              <div className="mt-4 p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200/60 dark:border-white/5">
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-gray-500">Avg Risk Score Today</span>
                  <span className="text-amber-600 dark:text-amber-400 font-bold">42 / 100</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500" style={{ width: "42%", transition: "width 1s ease" }} />
                </div>
                <div className="flex justify-between text-xs mt-1 text-gray-400">
                  <span>LOW</span><span>MEDIUM</span><span>HIGH</span>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 -right-4 receipt-card px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 animate-float">
              ✓ PII Blocked
            </div>
            <div className="absolute -bottom-4 -left-4 receipt-card px-3 py-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 animate-float" style={{ animationDelay: "1s" }}>
              Shield Policy Applied
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Features Section ─────────────────────────────────────────────
function FeaturesSection() {
  const features = [
    {
      icon: "🔍", title: "Hybrid PII Detection",
      desc: "Regex + NER + contextual AI catches SSNs, emails, financials, medical records, and custom patterns with 99%+ accuracy.",
      light: "from-blue-50 to-indigo-50", dark: "dark:from-blue-600/10 dark:to-blue-600/5",
      border: "border-blue-200 dark:border-blue-500/20",
    },
    {
      icon: "🧠", title: "Smart Redaction",
      desc: "Don't just block — intelligently mask PII tokens and forward safe prompts. Employees get answers, data stays protected.",
      light: "from-purple-50 to-pink-50", dark: "dark:from-purple-600/10 dark:to-purple-600/5",
      border: "border-purple-200 dark:border-purple-500/20",
    },
    {
      icon: "⚡", title: "Department-Aware Policies",
      desc: "HR gets stricter rules than Engineering. Finance faces controls Marketing doesn't. Contextual, role-based governance.",
      light: "from-cyan-50 to-blue-50", dark: "dark:from-cyan-600/10 dark:to-cyan-600/5",
      border: "border-cyan-200 dark:border-cyan-500/20",
    },
    {
      icon: "📋", title: "Decision Receipts",
      desc: "Every governance action gets a human-readable receipt: risk score, entities, policy matched, action taken, and why.",
      light: "from-emerald-50 to-green-50", dark: "dark:from-green-600/10 dark:to-green-600/5",
      border: "border-emerald-200 dark:border-emerald-500/20",
    },
    {
      icon: "📊", title: "Real-Time Dashboard",
      desc: "Live feeds, risk heatmaps by department, 7-day trends, and full audit trails. The CISO view you've always needed.",
      light: "from-amber-50 to-yellow-50", dark: "dark:from-yellow-600/10 dark:to-yellow-600/5",
      border: "border-amber-200 dark:border-amber-500/20",
    },
    {
      icon: "🎯", title: "Risk Scoring Engine",
      desc: "Composite 0-100 risk score per prompt. Category-weighted, context-aware, department-calibrated scoring.",
      light: "from-red-50 to-rose-50", dark: "dark:from-red-600/10 dark:to-red-600/5",
      border: "border-red-200 dark:border-red-500/20",
    },
  ];

  return (
    <section id="features" className="py-24 bg-white dark:bg-transparent">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 text-xs font-semibold text-purple-600 dark:text-purple-400 mb-6">
            ENTERPRISE CAPABILITIES
          </div>
          <h2 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-4">
            Every Feature Enterprises<br /><span className="gradient-text">Actually Need</span>
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-lg max-w-2xl mx-auto">
            Built for security teams who need more than "block everything." AEGIS enforces governance while preserving productivity.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div key={i}
              className={`p-6 rounded-2xl bg-gradient-to-br ${f.light} ${f.dark} border ${f.border} hover:-translate-y-1 hover:shadow-lg transition-all duration-300 card-enter`}
              style={{ animationDelay: `${i * 0.08}s` }}>
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{f.title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── How It Works ─────────────────────────────────────────────────
function HowItWorksSection() {
  const steps = [
    { n: "01", title: "Intercept", desc: "Employee sends a prompt to any LLM. AEGIS silently intercepts it via API proxy.", icon: "→", c: "#6366f1" },
    { n: "02", title: "Detect", desc: "Hybrid engine (regex + NER + LLM) identifies sensitive data in milliseconds.", icon: "🔍", c: "#a855f7" },
    { n: "03", title: "Score", desc: "Each entity is scored by category, context, and department. A composite 0–100 risk score is calculated.", icon: "⚡", c: "#3b82f6" },
    { n: "04", title: "Decide", desc: "Department policies determine: APPROVE, REDACT (mask + forward), BLOCK, or ESCALATE.", icon: "🛡", c: "#10b981" },
    { n: "05", title: "Receipt", desc: "A signed audit receipt is generated: entities, policy matched, action, risk breakdown, and full rationale.", icon: "📋", c: "#f97316" },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-gray-50 dark:bg-transparent relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 relative">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 text-xs font-semibold text-cyan-600 dark:text-cyan-400 mb-6">
            HOW IT WORKS
          </div>
          <h2 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-4">
            From Prompt to Receipt<br /><span className="gradient-text">in Milliseconds</span>
          </h2>
        </div>
        <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-6">
          {steps.map((s, i) => (
            <div key={i}
              className="p-5 rounded-2xl bg-white dark:bg-white/3 border border-gray-200 dark:border-white/5 hover:border-indigo-300 dark:hover:border-white/10 transition-all duration-300 group card-enter text-center"
              style={{ animationDelay: `${i * 0.08}s` }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black mx-auto mb-4 transition-transform group-hover:scale-110"
                style={{ background: `${s.c}18`, border: `1px solid ${s.c}40`, color: s.c }}>
                {s.icon}
              </div>
              <span className="text-3xl font-black opacity-10 block mb-1" style={{ color: s.c }}>{s.n}</span>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm">{s.title}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── About Section ────────────────────────────────────────────────
function AboutSection() {
  return (
    <section id="about" className="py-24 bg-white dark:bg-transparent">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-6">
              ABOUT AEGIS
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-6">
              Built for the<br /><span className="gradient-text">Enterprise</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-5">
              Every day, employees paste customer data, financial records, and confidential strategies into AI tools. Nobody is watching. AEGIS was built to fix that — without slowing anyone down.
            </p>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-8">
              Our mission: make every enterprise AI interaction{" "}
              <span className="text-gray-900 dark:text-white font-semibold">auditable, compliant, and safe</span> — without sacrificing productivity.
            </p>
            {/* Compliance badges */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { v: "GDPR", l: "Compliant", c: "#6366f1" },
                { v: "HIPAA", l: "Ready", c: "#10b981" },
                { v: "SOX", l: "Audit Trail", c: "#f97316" },
                { v: "ISO 27001", l: "Aligned", c: "#3b82f6" },
              ].map(badge => (
                <div key={badge.v}
                  className="p-4 rounded-xl border border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-white/3 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: badge.c }} />
                  <div>
                    <div className="text-sm font-black gradient-text">{badge.v}</div>
                    <div className="text-xs text-gray-500">{badge.l}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            {[
              { icon: "🏢", t: "Enterprise-First Architecture", d: "Multi-department policy engine, role-based access, full audit trails. Built for real compliance obligations." },
              { icon: "⚡", t: "Zero Productivity Impact", d: "Smart redaction means employees get their answers — with sensitive data safely masked. No binary block/allow." },
              { icon: "🔐", t: "Explainable Decisions", d: "Every governance action has a human-readable receipt. Build trust with employees, satisfy auditors." },
              { icon: "🌐", t: "Model Agnostic", d: "Works with ChatGPT, Claude, Copilot, Gemini, and any OpenAI-compatible API. One proxy to rule them all." },
            ].map((item, i) => (
              <div key={i}
                className="flex gap-4 p-5 rounded-2xl bg-white dark:bg-white/3 border border-gray-200 dark:border-white/5 hover:border-indigo-300 dark:hover:border-white/10 transition-all card-enter shadow-sm dark:shadow-none"
                style={{ animationDelay: `${i * 0.1}s` }}>
                <span className="text-2xl flex-shrink-0">{item.icon}</span>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white mb-1">{item.t}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{item.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Contact Section ──────────────────────────────────────────────
function ContactSection() {
  const [form, setForm] = useState({ name: "", email: "", company: "", msg: "" });
  const [sent, setSent] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    setForm({ name: "", email: "", company: "", msg: "" });
    setTimeout(() => setSent(false), 5000);
  };

  return (
    <section id="contact" className="py-24 bg-gray-50 dark:bg-transparent">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-xs font-semibold text-blue-600 dark:text-blue-400 mb-6">
              GET IN TOUCH
            </div>
            <h2 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-6">
              Ready to Govern<br /><span className="gradient-text">Your AI?</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed mb-8">
              Schedule a demo, request enterprise pricing, or just say hello. Our team responds within 24 hours.
            </p>
            <div className="space-y-4">
              {[
                { i: "✉", l: "Email", v: "enterprise@aegis.ai" },
                { i: "🌐", l: "Website", v: "www.aegis.ai" },
                { i: "📍", l: "HQ", v: "San Francisco, CA" },
                { i: "⏱", l: "Response Time", v: "< 24 hours" },
              ].map(c => (
                <div key={c.l} className="flex items-center gap-4">
                  <span className="w-10 h-10 rounded-xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/5 flex items-center justify-center text-lg flex-shrink-0 shadow-sm">
                    {c.i}
                  </span>
                  <div>
                    <div className="text-xs text-gray-500">{c.l}</div>
                    <div className="text-sm font-medium text-gray-800 dark:text-gray-300">{c.v}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="receipt-card p-8">
            {sent ? (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">✅</div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Message Sent!</h3>
                <p className="text-gray-500 dark:text-gray-400">We will get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Request a Demo</h3>
                {[
                  { k: "name", l: "Full Name", t: "text", p: "John Smith" },
                  { k: "email", l: "Work Email", t: "email", p: "john@company.com" },
                  { k: "company", l: "Company", t: "text", p: "Acme Corporation" },
                ].map(f => (
                  <div key={f.k}>
                    <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1.5">{f.l}</label>
                    <input type={f.t} placeholder={f.p}
                      value={form[f.k as keyof typeof form]}
                      onChange={e => setForm(p => ({ ...p, [f.k]: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-400/30 transition-all" />
                  </div>
                ))}
                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1.5">Message</label>
                  <textarea rows={4} placeholder="Tell us about your AI governance needs..."
                    value={form.msg}
                    onChange={e => setForm(p => ({ ...p, msg: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-600 text-sm focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-400/30 transition-all resize-none" />
                </div>
                <button type="submit"
                  className="w-full py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 hover:opacity-90 transition-all shadow-lg shadow-indigo-500/25">
                  Send Message →
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ───────────────────────────────────────────────────────
function Footer() {
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <footer className="border-t border-gray-200 dark:border-white/5 py-12 bg-white dark:bg-transparent">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <AegisLogo size={24} />
              <span className="font-bold gradient-text">AEGIS</span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">AI Enterprise Governance & Interception System. Turning shadow AI into governed AI.</p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">Navigation</h4>
            <ul className="space-y-2">
              {[["home", "Home"], ["about", "About Us"], ["contact", "Contact"]].map(([id, l]) => (
                <li key={id}>
                  <button onClick={() => go(id)} className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 transition-colors">{l}</button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">Product</h4>
            <ul className="space-y-2">
              {["Dashboard", "Decision Stream", "Policy Engine", "Red Team", "API"].map(l => (
                <li key={l}>
                  <Link href="/login" className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 transition-colors">{l}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">Compliance</h4>
            <ul className="space-y-2">
              {["GDPR", "HIPAA", "SOX", "ISO 27001", "Privacy Policy"].map(l => (
                <li key={l}><a href="#" className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-300 transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-200 dark:border-white/5 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-gray-400">© 2026 AEGIS Technologies, Inc. All rights reserved.</p>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span className="live-indicator w-1.5 h-1.5" />All systems operational
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Export ──────────────────────────────────────────────────
export default function LandingPage() {
  const { dark, toggle } = useDarkMode();

  return (
    <div className="min-h-screen">
      <NavBar dark={dark} toggle={toggle} />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <AboutSection />
      <ContactSection />
      <Footer />
    </div>
  );
}
