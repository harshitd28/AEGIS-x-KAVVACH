"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Mic, Plus, Shield } from "lucide-react";
import { API_BASE } from "@/lib/api";

function getTimeBasedGreeting(): string {
  if (typeof window === "undefined") return "Good day";
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getDisplayName(): string {
  if (typeof window === "undefined") return "there";
  try {
    const raw = localStorage.getItem("aegis_auth") || localStorage.getItem("aegis_user");
    if (!raw) return "there";
    const data = JSON.parse(raw);
    const name = data?.user?.name ?? data?.name;
    if (typeof name === "string" && name.trim()) return name.trim();
  } catch {
    // ignore
  }
  return "there";
}

type GovernanceMetadata = {
  request_id: string;
  decision: string;
  risk_score: number;
  risk_level: string;
  entities_detected: number;
  processing_time_ms: number;
  receipt_id?: string;
};

type KavvachResponse = {
  llm_response: {
    choices?: { message?: { content?: string } }[];
  };
  governance_metadata: GovernanceMetadata;
  receipt?: Record<string, unknown>;
  /** When REDACT was applied, this is the prompt actually sent to the LLM */
  sanitized_prompt?: string | null;
};

const MODELS = [
  { id: "gemini-flash-latest", label: "Gemini Flash (latest)" },
];

export default function KavvachPage() {
  const pathname = usePathname();
  const router = useRouter();
  const logsHref = pathname?.startsWith("/dashboard") ? "/dashboard/kavvach/logs" : "/kavvach/logs";

  // When on standalone /kavvach, check auth and redirect to dashboard so sidebar is always visible for logged-in users
  const [standaloneChecked, setStandaloneChecked] = useState(pathname?.startsWith("/dashboard") ?? true);
  useEffect(() => {
    if (pathname?.startsWith("/dashboard")) {
      setStandaloneChecked(true);
      return;
    }
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("aegis_auth");
    if (raw) {
      try {
        JSON.parse(raw);
        router.replace("/dashboard/kavvach");
        return;
      } catch {
        // ignore invalid auth
      }
    }
    setStandaloneChecked(true);
  }, [pathname, router]);

  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("gemini-flash-latest");
  const [openModelMenu, setOpenModelMenu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<KavvachResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const gm = result?.governance_metadata;
  const llmText =
    result?.llm_response?.choices?.[0]?.message?.content ??
    "Model output will appear here once you send a prompt.";

  // Live PII warning: match patterns that backend would redact
  const containsSensitiveSecret = (() => {
    if (!prompt.trim()) return false;
    const p = prompt;
    if (/AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{10,}|AKIA[A-Z0-9]{16}/.test(p)) return true;
    if (/(?:PASSWORD|DB_PASSWORD|SECRET|API_TOKEN|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY)\s*=\s*\S+/i.test(p)) return true;
    if (/[A-Za-z0-9_-]{32,}/.test(p)) return true;
    if (/\bEMP[-_][A-Za-z0-9]+/i.test(p)) return true;
    if (/\d{4}\s?\d{4}\s?\d{4}/.test(p)) return true;
    if (/\b[6-9]\d{9}\b/.test(p)) return true;
    if (/₹\d/.test(p)) return true;
    return false;
  })();

  const send = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/v1/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Aegis-Department": "engineering",
          "X-Aegis-User-Name": "Harshit",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 2048,
        }),
      });
      if (!res.ok) throw new Error(`Backend returned ${res.status}`);
      const data = (await res.json()) as KavvachResponse;
      setResult(data);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not connect to AEGIS backend.",
      );
    } finally {
      setLoading(false);
    }
  };

  const activeModel = MODELS.find((m) => m.id === model) ?? MODELS[0];
  const [greeting, setGreeting] = useState("Good day");
  const [displayName, setDisplayName] = useState("there");
  useEffect(() => {
    setGreeting(getTimeBasedGreeting());
    setDisplayName(getDisplayName());
  }, []);

  const decision = gm?.decision ?? "—";
  const riskBadge =
    gm && gm.risk_score >= 70
      ? { label: "High", cls: "text-[#FCA5A5] bg-[rgba(239,68,68,0.14)] border-[rgba(239,68,68,0.24)]" }
      : gm && gm.risk_score >= 40
        ? { label: "Medium", cls: "text-[#FCD34D] bg-[rgba(245,158,11,0.14)] border-[rgba(245,158,11,0.24)]" }
        : gm
          ? { label: "Low", cls: "text-[#A7F3D0] bg-[rgba(16,185,129,0.14)] border-[rgba(16,185,129,0.24)]" }
          : null;

  // On standalone /kavvach, wait for auth check so we can redirect to dashboard (with sidebar) without flashing full page
  if (!standaloneChecked && pathname && !pathname.startsWith("/dashboard")) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0A0A0A]">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-[#FF7A00]/30 border-t-[#FF7A00] rounded-full animate-spin mb-3" />
          <p className="text-sm text-[#8E8E8E]">Opening Kavvach…</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full flex flex-col"
      style={{
        background:
          "radial-gradient(circle at top, rgba(255,122,0,0.12) 0%, transparent 55%), radial-gradient(circle at bottom, rgba(255,122,0,0.10) 0%, transparent 60%), #0A0A0A",
      }}
    >
      {/* Top nav */}
      <header className="mx-auto w-full max-w-6xl px-6 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-[rgba(255,122,0,0.32)] bg-[#101010] shadow-[0_0_18px_rgba(255,122,0,0.35)]">
              <Shield className="h-4 w-4 text-[#FF7A00]" />
              <div className="pointer-events-none absolute inset-0 rounded-xl border border-[rgba(255,255,255,0.06)]/60" />
            </div>
            <span className="text-lg font-semibold tracking-[0.12em] text-[#F5F5F5]">
              Kavvach
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link
              href={logsHref}
              className="rounded-full bg-[#151515] px-3 py-1.5 text-[11px] text-[#B8B8B8] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.10)] hover:text-[#F5F5F5] transition-colors"
            >
              Logs
            </Link>
            <button className="ml-2 flex items-center gap-2 rounded-full bg-[#151515] px-2.5 py-1.5 border border-[rgba(255,255,255,0.10)]">
              <span className="h-6 w-6 rounded-full bg-[#FF7A00] text-[10px] font-semibold text-white flex items-center justify-center">
                H
              </span>
              <span className="text-[11px] text-[#B8B8B8]">Harshit</span>
              <span className="text-[10px] text-[#8E8E8E]">▾</span>
            </button>
          </div>
        </div>
        <div className="mt-3 h-px w-full bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.12)] to-transparent" />
      </header>

      {/* Centered content */}
      <main className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-3xl px-4 pb-16 pt-4 text-center">
          {/* Greeting — time-based + dynamic name */}
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-semibold text-[#F5F5F5] mb-1">
              {greeting}, {displayName}
            </h1>
            <p className="text-sm text-[#8E8E8E]">
              Secure AI access with governance built in.
            </p>
          </div>

          {/* Composer */}
          <div className="relative mx-auto max-w-3xl">
            <div
              className="relative flex items-center gap-3 rounded-2xl px-4 py-3 md:py-4"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.00) 100%), #161616",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,0.05), 0 0 0 1px rgba(255,255,255,0.06), 0 18px 40px rgba(0,0,0,0.45)",
              }}
            >
              <button className="flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(255,255,255,0.10)] bg-[#181818] text-[#B8B8B8] hover:bg-[#1E1E1E] text-xs transition-colors">
                <Plus className="h-3.5 w-3.5" />
              </button>

              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="How can I help you today?"
                className="flex-1 resize-none bg-transparent text-sm text-[#F5F5F5] placeholder:text-[#8E8E8E] outline-none border-none pr-2"
              />

              {/* Model selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenModelMenu((v) => !v)}
                  className="flex items-center gap-1 rounded-full bg-[#181818] px-3 py-1.5 text-[11px] text-[#B8B8B8] border border-[rgba(255,255,255,0.10)] hover:border-[rgba(255,255,255,0.18)] transition-colors"
                >
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FF7A00] shadow-[0_0_6px_rgba(255,122,0,0.8)]" />
                  <span>{activeModel.label}</span>
                  <span className="text-[9px] text-[#8E8E8E]">▾</span>
                </button>
                {openModelMenu && (
                  <div
                    className="absolute right-0 z-20 mt-2 w-40 rounded-xl border bg-[#121212] text-left shadow-[0_18px_40px_rgba(0,0,0,0.60)]"
                    style={{
                      borderColor: "rgba(255,255,255,0.10)",
                      backdropFilter: "blur(18px)",
                    }}
                  >
                    {MODELS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setModel(m.id);
                          setOpenModelMenu(false);
                        }}
                        className={`w-full px-3 py-2 text-[11px] text-left transition-colors ${
                          m.id === model
                            ? "bg-[rgba(255,122,0,0.16)] text-[#F5F5F5]"
                            : "text-[#B8B8B8] hover:bg-[rgba(255,255,255,0.04)]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(255,255,255,0.12)] bg-[#181818] text-[#B8B8B8] hover:bg-[#1E1E1E] transition-colors">
                <Mic className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Send button */}
            <div className="mt-3 flex justify-end">
              <button
                onClick={send}
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-2 rounded-[14px] px-6 py-2 text-xs font-semibold text-white disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background:
                    "linear-gradient(180deg, #FF9A2F 0%, #FF7A00 45%, #C85A00 100%)",
                  boxShadow:
                    "inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 26px rgba(255,122,0,0.30)",
                }}
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{loading ? "Sending…" : "Send"}</span>
              </button>
            </div>
          </div>

          {containsSensitiveSecret && (
            <div className="mt-4 rounded-xl border border-[rgba(248,113,113,0.65)] bg-[rgba(127,29,29,0.90)] px-3 py-3 text-[11px] text-left text-[#FEE2E2]">
              <div className="font-semibold mb-1">⚠ Sensitive data detected</div>
              <p className="mb-0">
                Your message contains data we treat as sensitive (IDs, phone, salary, Aadhaar, API keys, passwords).
                It will be <strong>redacted before sending</strong> to the model. Do not share real secrets here.
              </p>
            </div>
          )}

          {/* Quick chips */}
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px]">
            {["Report", "Research", "Compliance", "Secure File"].map((label) => (
              <button
                key={label}
                className="flex items-center gap-1 rounded-full bg-[#171717] px-3 py-1 text-[#B8B8B8] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.10)] transition-colors"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF7A00]" />
                {label}
              </button>
            ))}
          </div>

          {/* Bottom status line */}
          <div className="mt-4 text-[11px] text-[#8E8E8E]">
            All activity logged and monitored •{" "}
            <span className="text-[#FF7A00]">Policies enforced</span> • LLM usage{" "}
            <span className="text-[#FF7A00]">tracked</span>
          </div>

          {/* Conversation area – user + model reply */}
          <div className="mt-10 text-left rounded-2xl bg-[#101010] border border-[rgba(255,255,255,0.06)] px-4 py-4 max-h-80 overflow-y-auto">
            <div className="mb-3 flex items-center justify-between text-[11px] text-[#B8B8B8]">
              <div>
                <span className="font-semibold text-[#F5F5F5]">Decision:</span>{" "}
                {decision}
                {riskBadge && (
                  <span
                    className={`ml-2 inline-flex items-center rounded-full border px-2 py-[2px] ${riskBadge.cls}`}
                  >
                    {riskBadge.label} · {gm?.risk_score.toFixed(0)}
                  </span>
                )}
              </div>
              {gm && (
                <span>
                  {gm.entities_detected} entities · {gm.processing_time_ms}ms
                </span>
              )}
            </div>

            {!result && !error && (
              <p className="text-[12px] text-[#8E8E8E]">
                Your conversation with Kavvach will appear here after you send a prompt.
              </p>
            )}

            {prompt && !result?.sanitized_prompt && (
              <div className="mb-3 flex justify-end">
                <div className="max-w-[80%] rounded-2xl bg-[#181818] border border-[rgba(255,255,255,0.10)] px-3 py-2 text-[12px] text-[#F5F5F5]">
                  {prompt}
                </div>
              </div>
            )}

            {result?.sanitized_prompt != null && (
              <div className="mb-3 rounded-2xl bg-[#0f1f0f] border border-[rgba(34,197,94,0.25)] px-3 py-2 text-[12px]">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#22C55E] mb-1.5">
                  Prompt sent to model (redacted)
                </div>
                <p className="text-[#B8B8B8] whitespace-pre-wrap leading-relaxed">
                  {result.sanitized_prompt}
                </p>
              </div>
            )}

            {result && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl bg-[#141414] border border-[rgba(255,255,255,0.10)] px-3 py-2 text-[12px] text-[#B8B8B8] whitespace-pre-wrap leading-relaxed">
                  {llmText}
                </div>
              </div>
            )}

            {error && (
              <div className="mt-3 text-[11px] text-[#FCA5A5]">
                Backend error: {error}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}


