"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Shield, ArrowLeft, User } from "lucide-react";
import { api, type DecisionListItem } from "@/lib/api";

type LogsViewProps = {
  backHref: string;
  backLabel?: string;
};

export function LogsView({ backHref, backLabel = "Back" }: LogsViewProps) {
  const [logs, setLogs] = useState<DecisionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [employeeFilter, setEmployeeFilter] = useState<string>("");

  useEffect(() => {
    api
      .recent(100)
      .then((data) => setLogs(Array.isArray(data) ? data : []))
      .catch(() => setError("Failed to load logs"))
      .finally(() => setLoading(false));
  }, []);

  const employees = useMemo(() => {
    const names = new Set((logs || []).map((r) => r.user_name || "—").filter(Boolean));
    return Array.from(names).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    if (!employeeFilter) return logs;
    return logs.filter((row) => (row.user_name || "—") === employeeFilter);
  }, [logs, employeeFilter]);

  const employeeStats = useMemo(() => {
    if (!employeeFilter || filteredLogs.length === 0) return null;
    const total = filteredLogs.length;
    const byAction: Record<string, number> = {};
    let riskSum = 0;
    let riskCount = 0;
    filteredLogs.forEach((row) => {
      const a = row.decision_action || "—";
      byAction[a] = (byAction[a] || 0) + 1;
      if (row.risk_score != null) {
        riskSum += row.risk_score;
        riskCount++;
      }
    });
    return {
      total,
      byAction,
      avgRisk: riskCount ? (riskSum / riskCount).toFixed(1) : "—",
    };
  }, [employeeFilter, filteredLogs]);

  const riskClass = (level: string) => {
    const l = (level || "").toUpperCase();
    if (l === "HIGH") return "text-[#FCA5A5] bg-[rgba(239,68,68,0.14)] border-[rgba(239,68,68,0.24)]";
    if (l === "MEDIUM") return "text-[#FCD34D] bg-[rgba(245,158,11,0.14)] border-[rgba(245,158,11,0.24)]";
    return "text-[#A7F3D0] bg-[rgba(16,185,129,0.14)] border-[rgba(16,185,129,0.24)]";
  };

  const actionClass = (action: string) => {
    const a = (action || "").toUpperCase();
    if (a === "BLOCK") return "text-[#FCA5A5]";
    if (a === "REDACT") return "text-[#FCD34D]";
    if (a === "APPROVE") return "text-[#A7F3D0]";
    return "text-[#B8B8B8]";
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col"
      style={{
        background:
          "radial-gradient(circle at top, rgba(255,122,0,0.12) 0%, transparent 55%), #0A0A0A",
      }}
    >
      <header className="mx-auto w-full max-w-6xl px-6 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-[#B8B8B8] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.10)] hover:text-[#F5F5F5] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </Link>
            <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-[rgba(255,122,0,0.32)] bg-[#101010]">
              <Shield className="h-4 w-4 text-[#FF7A00]" />
            </div>
            <span className="text-lg font-semibold tracking-[0.12em] text-[#F5F5F5]">
              Kavvach Logs
            </span>
          </div>
        </div>
        <div className="mt-3 h-px w-full bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.12)] to-transparent" />
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-6 space-y-4">
        {/* Employee filter + analysis */}
        {!loading && !error && logs.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#B8B8B8] flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              View by employee
            </span>
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#161616] border border-[rgba(255,255,255,0.10)] text-[#F5F5F5] text-xs focus:border-[#FF7A00]/50 outline-none"
            >
              <option value="">All employees</option>
              {employees.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            {employeeStats && (
              <div className="flex flex-wrap items-center gap-4 ml-2 pl-4 border-l border-[rgba(255,255,255,0.08)]">
                <span className="text-[11px] text-[#8E8E8E]">
                  <strong className="text-[#F5F5F5]">{employeeStats.total}</strong> requests
                </span>
                <span className="text-[11px] text-[#8E8E8E]">
                  Avg risk <strong className="text-[#F5F5F5]">{employeeStats.avgRisk}</strong>
                </span>
                {Object.entries(employeeStats.byAction).map(([action, count]) => (
                  <span key={action} className={`text-[11px] ${actionClass(action)}`}>
                    {action}: {count}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {loading && (
          <p className="text-sm text-[#8E8E8E]">Loading recent activity…</p>
        )}
        {error && (
          <p className="text-sm text-[#FCA5A5]">{error}</p>
        )}
        {!loading && !error && logs.length === 0 && (
          <p className="text-sm text-[#8E8E8E]">No log entries yet.</p>
        )}
        {!loading && !error && filteredLogs.length === 0 && logs.length > 0 && (
          <p className="text-sm text-[#8E8E8E]">No entries for this employee.</p>
        )}
        {!loading && !error && filteredLogs.length > 0 && (
          <div className="rounded-2xl bg-[#101010] border border-[rgba(255,255,255,0.06)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-[rgba(255,255,255,0.08)]">
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">Time</th>
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">User</th>
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">Dept</th>
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">Decision</th>
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">Risk</th>
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">Entities</th>
                    <th className="px-4 py-3 font-semibold text-[#B8B8B8]">Preview</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.02)]"
                    >
                      <td className="px-4 py-2.5 text-[#8E8E8E] whitespace-nowrap">
                        {row.timestamp
                          ? new Date(row.timestamp).toLocaleString(undefined, {
                              dateStyle: "short",
                              timeStyle: "short",
                            })
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-[#F5F5F5]">{row.user_name ?? "—"}</td>
                      <td className="px-4 py-2.5 text-[#B8B8B8]">{row.department ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        <span className={actionClass(row.decision_action ?? "")}>
                          {row.decision_action ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex rounded-full border px-2 py-[2px] ${riskClass(
                            row.risk_level ?? ""
                          )}`}
                        >
                          {row.risk_level ?? "—"} {row.risk_score != null ? row.risk_score : ""}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[#B8B8B8]">{row.entity_count ?? 0}</td>
                      <td className="px-4 py-2.5 text-[#8E8E8E] max-w-[200px] truncate">
                        {row.prompt_preview ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
