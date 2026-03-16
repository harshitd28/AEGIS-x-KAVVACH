"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  fetchDashboardStats,
  fetchRecentDecisions,
  fetchHeatmapData,
  fetchTimeline,
  type DashboardStats,
  type DecisionListItem,
  type HeatmapCell,
} from "@/lib/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import { formatDistanceToNow } from "date-fns";
import { Activity, ShieldAlert, ShieldCheck, TrendingUp } from "lucide-react";

const DECISION_COLORS: Record<string, string> = {
  APPROVE: "#10b981",
  REDACT: "#f59e0b",
  BLOCK: "#ef4444",
  ESCALATE: "#f97316",
  TRANSFORM: "#8b5cf6",
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<DecisionListItem[]>([]);
  const [heatmap, setHeatmap] = useState<HeatmapCell[]>([]);
  const [timeline, setTimeline] = useState<{ date: string; count: number; avg_risk: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [s, r, h, t] = await Promise.all([
          fetchDashboardStats(),
          fetchRecentDecisions(15),
          fetchHeatmapData(),
          fetchTimeline(7),
        ]);
        if (!cancelled) {
          setStats(s);
          setRecent(r);
          setHeatmap(h);
          setTimeline(t);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="border-aegis-border bg-aegis-card">
              <CardHeader className="pb-2"><div className="h-4 w-32 animate-pulse rounded bg-aegis-border" /></CardHeader>
              <CardContent><div className="h-8 w-20 animate-pulse rounded bg-aegis-border" /></CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-aegis-border bg-aegis-card">
        <CardContent className="pt-6">
          <p className="text-aegis-red">{error}</p>
          <p className="mt-2 text-sm text-gray-400">Ensure the backend is running on port 8000.</p>
        </CardContent>
      </Card>
    );
  }

  const dist = stats?.decision_distribution ?? {};
  const blocked = (dist.BLOCK ?? 0) + (dist.ESCALATE ?? 0);
  const redacted = dist.REDACT ?? 0;
  const riskLevels = ["NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"];
  const riskChartData = riskLevels.map((level) => ({ name: level, count: stats?.risk_level_distribution?.[level] ?? 0 }));
  const pieData = Object.entries(dist).filter(([, v]) => (v as number) > 0).map(([name, value]) => ({ name, value: value as number }));

  const depts = ["hr", "finance", "engineering", "sales", "legal", "marketing"];
  const categories = ["PII", "FINANCIAL", "EMAIL", "PERSON"];
  const heatmapGrid = depts.map((dept) => {
    const row: Record<string, number | string> = { department: dept };
    categories.forEach((cat) => {
      const cell = heatmap.find((c) => c.department === dept && (c.risk_category === cat || (cat === "PII" && c.risk_category !== "FINANCIAL" && c.risk_category !== "EMAIL" && c.risk_category !== "PERSON")));
      row[cat] = cell?.count ?? 0;
    });
    return row;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Total Prompts Scanned</CardTitle>
            <Activity className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats?.total_requests ?? 0}</div>
          </CardContent>
        </Card>
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Threats Blocked</CardTitle>
            <ShieldAlert className="h-4 w-4 text-aegis-red" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-aegis-red">{blocked}</div>
          </CardContent>
        </Card>
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Data Redacted</CardTitle>
            <ShieldCheck className="h-4 w-4 text-aegis-yellow" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-aegis-yellow">{redacted}</div>
          </CardContent>
        </Card>
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Avg Risk Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats?.avg_risk_score?.toFixed(1) ?? 0}/100</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader>
            <CardTitle>Risk Score Distribution</CardTitle>
            <CardDescription>By risk level</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={riskChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1e293b" }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader>
            <CardTitle>Decision Distribution</CardTitle>
            <CardDescription>Approved, redacted, blocked</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={DECISION_COLORS[pieData[i].name] ?? "#6b7280"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1e293b" }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader>
            <CardTitle>Department × Risk</CardTitle>
            <CardDescription>Heatmap (counts)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-aegis-border">
                    <th className="p-2 text-left text-gray-400">Dept</th>
                    {categories.map((c) => <th key={c} className="p-2 text-center text-gray-400">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {heatmapGrid.map((row) => (
                    <tr key={row.department} className="border-b border-aegis-border/50">
                      <td className="p-2 font-medium capitalize text-gray-300">{row.department}</td>
                      {categories.map((c) => {
                        const v = Number(row[c] ?? 0);
                        const intensity = Math.min(1, v / 20);
                        return (
                          <td key={c} className="p-2 text-center">
                            <span
                              className="inline-block rounded px-2 py-0.5 text-xs"
                              style={{ backgroundColor: `rgba(239, 68, 68, ${0.2 + intensity * 0.8})` }}
                            >
                              {v}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader>
            <CardTitle>Live Decision Feed</CardTitle>
            <CardDescription>Most recent</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-[280px] space-y-2 overflow-y-auto">
              {recent.length === 0 ? (
                <p className="text-sm text-gray-500">No decisions yet.</p>
              ) : (
                recent.map((d) => (
                  <Link
                    key={d.id}
                    href={`/receipt/${d.id}`}
                    className="block rounded-lg border border-aegis-border bg-aegis-bg/50 p-3 transition-colors hover:bg-aegis-border/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-gray-500">{d.timestamp ? formatDistanceToNow(new Date(d.timestamp), { addSuffix: true }) : "—"}</span>
                      <Badge
                        variant="outline"
                        className={
                          d.decision_action === "APPROVE"
                            ? "border-aegis-green text-aegis-green"
                            : d.decision_action === "REDACT"
                              ? "border-aegis-yellow text-aegis-yellow"
                              : "border-aegis-red text-aegis-red"
                        }
                      >
                        {d.decision_action}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-gray-300">{d.user_name} · {d.department}</p>
                    <p className="mt-0.5 truncate text-xs text-gray-500">{d.prompt_preview || "—"}</p>
                    <p className="mt-1 text-xs text-gray-500">Risk: {d.risk_score?.toFixed(0) ?? "—"}</p>
                  </Link>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader>
          <CardTitle>7-Day Trend</CardTitle>
          <CardDescription>Daily prompt volume</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #1e293b" }} />
              <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
