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

const PLANS = [
  {
    name: "Starter",
    desc: "For teams exploring AI governance.",
    price: "₹49,999",
    period: "per month",
    cta: "Get started",
    href: "/login",
    features: ["Up to 10K prompts/month", "Hybrid PII detection", "Basic policies", "Email support"],
    highlight: false,
  },
  {
    name: "Professional",
    desc: "For growing teams and departments.",
    price: "₹1,49,999",
    period: "per month",
    cta: "Start free trial",
    href: "/login",
    features: ["Up to 100K prompts/month", "Department-aware policies", "Decision receipts & audit logs", "Priority support", "Kavvach for employees"],
    highlight: true,
  },
  {
    name: "Enterprise",
    desc: "For organizations with full compliance needs.",
    price: "Custom",
    period: "",
    cta: "Contact sales",
    href: "/#contact",
    features: ["Unlimited prompts", "Custom policies & SLAs", "Dedicated success manager", "SSO & advanced RBAC", "On-prem / VPC options"],
    highlight: false,
  },
];

export default function PricingPage() {
  const { ref, inView } = useInView();
  return (
    <div className="min-h-screen bg-[color:var(--aegis-bg)] text-[color:var(--aegis-text)]">
      <MarketingNav />
      <main className="pt-24 pb-20">
        <section ref={ref} className={`max-w-5xl mx-auto px-6 py-16 ${inView ? "reveal" : ""}`}>
          <div className="reveal-item">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-200/80 dark:bg-white/5 border border-gray-300/80 dark:border-white/10 text-xs font-semibold text-gray-600 dark:text-gray-400 mb-6">
              PRICING
            </div>
          </div>
          <h1 className="text-4xl lg:text-5xl font-black text-gray-900 dark:text-white mb-4 reveal-item">
            Simple, transparent pricing.
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-xl mb-16 reveal-item">
            All prices in Indian Rupees (₹). Choose the plan that fits your team. Scale as you grow.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan, i) => (
              <div
                key={plan.name}
                className={`reveal-item rounded-2xl border p-8 flex flex-col transition-all duration-300 hover:shadow-lg ${
                  plan.highlight
                    ? "border-indigo-400/50 dark:border-indigo-500/40 bg-gray-50 dark:bg-white/5 shadow-md"
                    : "border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-gray-300 dark:hover:border-white/15"
                }`}
                style={{ transitionDelay: `${0.15 + i * 0.08}s` }}
              >
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{plan.name}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">{plan.desc}</p>
                <div className="flex items-baseline gap-1.5 mb-6">
                  <span className="text-3xl font-black text-gray-900 dark:text-white">{plan.price}</span>
                  {plan.period && <span className="text-sm text-gray-500 dark:text-gray-400">{plan.period}</span>}
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span className="text-indigo-500 dark:text-indigo-400 font-bold">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.href}
                  className={`block w-full py-3.5 rounded-xl text-center text-sm font-semibold transition-all ${
                    plan.highlight
                      ? "text-white bg-gradient-to-r from-indigo-500 to-blue-500 hover:opacity-90"
                      : "text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-white/15 hover:border-indigo-400/50 dark:hover:border-indigo-500/50"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>

          <p className="reveal-item text-center text-sm text-gray-500 dark:text-gray-400 mt-12" style={{ transitionDelay: "0.45s" }}>
            All plans include detection, scoring, and audit receipts. Need a custom quote?{" "}
            <Link href="/#contact" className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">Contact us</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}
