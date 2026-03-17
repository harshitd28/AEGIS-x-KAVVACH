"use client";
import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import MarketingNav from "@/components/MarketingNav";

function useInView(once = true) {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setInView(true); else if (!once) setInView(false); },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [once]);
  return { ref, inView };
}

const FEATURES = [
  {
    title: "Hybrid PII detection",
    desc: "Regex and NER catch SSNs, emails, financials, medical data, and custom patterns; structured PII (SSN, card numbers) gets high precision.",
  },
  {
    title: "Smart redaction",
    desc: "Mask sensitive tokens and forward safe prompts so employees get answers while data stays protected.",
  },
  {
    title: "Department-aware policies",
    desc: "HR, Finance, Legal, and Engineering get rules that match their risk. Contextual, role-based governance.",
  },
  {
    title: "Decision receipts",
    desc: "Every action gets a human-readable receipt: risk score, entities, policy matched, and full rationale.",
  },
  {
    title: "Real-time dashboard",
    desc: "Live decision feed, risk heatmaps by department, and full audit trails for CISOs and admins.",
  },
  {
    title: "Risk scoring engine",
    desc: "Composite 0–100 risk score per prompt. Category-weighted, context-aware, department-calibrated.",
  },
  {
    title: "Model agnostic",
    desc: "One proxy for ChatGPT, Claude, Copilot, Gemini, and any OpenAI-compatible API.",
  },
];

export default function FeaturesPage() {
  const { ref, inView } = useInView();
  return (
    <div className="min-h-screen bg-[color:var(--aegis-bg)] text-[color:var(--aegis-text)]">
      <MarketingNav />
      <main className="pt-24 pb-20">
        <section ref={ref} className={`max-w-4xl mx-auto px-6 py-16 ${inView ? "reveal" : ""}`}>
          <div className="reveal-item">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-200/80 dark:bg-white/5 border border-gray-300/80 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-400 mb-6">
              FEATURES
            </div>
          </div>
          <h1 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-4 reveal-item">
            Everything you need to govern AI.
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-xl mb-16 reveal-item">
            Built for security and compliance teams who need more than “block everything.” AEGIS enforces governance while preserving productivity.
          </p>

          <div className="space-y-12">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="reveal-item flex gap-8 items-start" style={{ transitionDelay: `${i * 0.06}s` }}>
                <span className="text-3xl font-light text-gray-300 dark:text-gray-600 tabular-nums w-10 flex-shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{f.title}</h2>
                  <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Kavvach – dedicated visual section */}
          <section className="mt-24 rounded-3xl overflow-hidden relative border border-gray-200 dark:border-white/10 reveal-item" style={{ transitionDelay: "0.5s" }}>
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-blue-500/10 dark:from-indigo-500/15 dark:to-blue-500/15 pointer-events-none" />
            <div className="absolute top-1/4 -left-20 w-72 h-72 rounded-full bg-indigo-400/20 dark:bg-indigo-500/15 blur-[80px] animate-kavvach-glow pointer-events-none" />
            <div className="absolute bottom-1/4 -right-20 w-64 h-64 rounded-full bg-blue-400/20 dark:bg-blue-500/15 blur-[70px] animate-kavvach-glow-delay pointer-events-none" />
            <div className="relative flex flex-col lg:flex-row items-center gap-12 lg:gap-16 p-10 lg:p-14">
              <div className="flex-1 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 border border-indigo-400/30 dark:border-indigo-400/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 mb-6">
                  KAVVACH
                </div>
                <h2 className="text-3xl lg:text-4xl font-black text-gray-900 dark:text-white mb-4">
                  One interface. Zero complexity. Full protection.
                </h2>
                <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed mb-6 max-w-xl mx-auto lg:mx-0">
                  Kavvach is the employee-facing shield. Your team uses AI through a single, secure console—no policy jargon, no audit noise. Every prompt is still governed by AEGIS: detected, scored, and redacted in real time. They get answers. You get control.
                </p>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto lg:mx-0">
                  <li className="flex items-center gap-2"><span className="text-indigo-500 dark:text-indigo-400 font-bold">✓</span> Same governance, simpler experience</li>
                  <li className="flex items-center gap-2"><span className="text-indigo-500 dark:text-indigo-400 font-bold">✓</span> No access to policies or audit logs</li>
                  <li className="flex items-center gap-2"><span className="text-indigo-500 dark:text-indigo-400 font-bold">✓</span> One place for all approved AI models</li>
                </ul>
              </div>
              <div className="flex-shrink-0 relative">
                <div className="animate-kavvach-float">
                  <div className="w-48 h-48 lg:w-56 lg:h-56 rounded-3xl bg-white/80 dark:bg-white/5 border border-gray-200/80 dark:border-white/10 flex items-center justify-center shadow-xl dark:shadow-none backdrop-blur-sm">
                    <svg className="w-24 h-24 lg:w-28 lg:h-28 text-indigo-500 dark:text-indigo-400" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M32 4L8 14v18c0 12 10 22 24 24s24-10 24-24V14L32 4z" className="animate-kavvach-shield-pulse" />
                      <path d="M22 32l8 8 16-16" strokeWidth="2.5" />
                    </svg>
                  </div>
                </div>
                <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-500 dark:bg-emerald-400 flex items-center justify-center shadow-lg animate-kavvach-glow-fast">
                  <span className="text-white text-xs font-black">✓</span>
                </div>
              </div>
            </div>
          </section>

          <div className="mt-16 pt-16 border-t border-gray-200 dark:border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 reveal-item" style={{ transitionDelay: "0.55s" }}>
            <p className="text-gray-600 dark:text-gray-400">
              Ready to see it in action?
            </p>
            <div className="flex gap-3">
              <Link href="/" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors">
                Home
              </Link>
              <Link href="/login" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 hover:opacity-90 transition-all">
                Log in
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
