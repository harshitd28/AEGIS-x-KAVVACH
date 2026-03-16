"use client";
import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import MarketingNav from "@/components/MarketingNav";

function AegisLogo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="ab1" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366f1" /><stop offset="50%" stopColor="#a855f7" /><stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id="ab2" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.4" /><stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" fill="url(#ab2)" />
      <path d="M24 3L6 10.5V25.5C6 35.4 14.1 44.7 24 47C33.9 44.7 42 35.4 42 25.5V10.5L24 3Z" stroke="url(#ab1)" strokeWidth="2" fill="none" />
      <path d="M16 24L21 29L32 18" stroke="url(#ab1)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function useInView(once = true) {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setInView(true);
        else if (!once) setInView(false);
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [once]);
  return { ref, inView };
}

const TIMELINE = [
  { label: "Who we are", title: "We're here to make AI safe for the enterprise.", body: "AEGIS is an AI Enterprise Governance & Interception System. We sit between your people and every LLM—so every prompt is detected, scored, governed, and explained. Your data stays yours. Your productivity stays high." },
  { label: "Our impact", title: "From shadow AI to governed AI.", body: "Employees use ChatGPT, Claude, and Copilot every day. Without governance, PII, financials, and confidential strategy can leave your walls. We built AEGIS so security and compliance teams get a single control plane: intercept, detect, decide, and audit—without blocking productivity. We redact intelligently, apply department-aware policies, and produce a signed receipt for every decision." },
  { label: "What we are", title: "One proxy. Every model. Full control.", body: "Enterprise-first governance layer in front of any LLM. Hybrid detection (regex + NER + LLM) for PII and sensitive data. Department-aware policies: approve, redact, block, or escalate. Explainable receipts for every decision—audit-ready. Built for CISOs and compliance; simple for employees (Kavvach)." },
  { label: "Mission", title: "Every enterprise AI interaction auditable, compliant, and safe.", body: "We're not here to slow you down. We're here to make sure your data never leaves without your say—and that every decision is visible and defensible." },
];

export default function AboutPage() {
  const { ref, inView } = useInView();

  return (
    <div className="min-h-screen bg-[color:var(--aegis-bg)] text-[color:var(--aegis-text)]">
      <MarketingNav />
      <main className="pt-24 pb-20">
        <div ref={ref} className={`max-w-4xl mx-auto px-6 py-16 ${inView ? "reveal" : ""}`}>
          <div className="reveal-item">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-200/80 dark:bg-white/5 border border-gray-300/80 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-400 mb-6">
              ABOUT US
            </div>
          </div>
          <h1 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-16 reveal-item">
            Our story & impact.
          </h1>

          <div className="space-y-14">
            {TIMELINE.map((item, i) => (
              <div key={item.label} className="reveal-item" style={{ transitionDelay: `${i * 0.08}s` }}>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-500 uppercase tracking-widest mb-2">{item.label}</p>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{item.title}</h2>
                <p className="text-gray-600 dark:text-gray-400 text-base leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 mt-14 reveal-item" style={{ transitionDelay: "0.35s" }}>
            {["GDPR", "HIPAA", "SOX", "ISO 27001"].map((v) => (
              <span key={v} className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-sm font-semibold text-gray-700 dark:text-gray-300">
                {v}
              </span>
            ))}
          </div>

          <div className="mt-20 pt-16 border-t border-gray-200 dark:border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 reveal-item" style={{ transitionDelay: "0.4s" }}>
            <div className="flex items-center gap-3">
              <AegisLogo size={40} />
              <span className="text-xl font-bold gradient-text">AEGIS</span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/#contact" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors">
                Contact
              </Link>
              <Link href="/login" className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-blue-500 hover:opacity-90 transition-all">
                Log in
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
