"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchDecisions, type DecisionListItem } from "@/lib/api";
import { format } from "date-fns";
import { FileText } from "lucide-react";

const DEPTS = ["All", "hr", "finance", "engineering", "sales", "legal", "marketing"];
const ACTIONS = ["All", "APPROVE", "REDACT", "BLOCK", "ESCALATE"];
const RISK_LEVELS = ["All", "NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function DecisionsPage() {
  const searchParams = useSearchParams();
  const [list, setList] = useState<DecisionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [department, setDepartment] = useState(searchParams?.get("department") || "All");
  const [action, setAction] = useState(searchParams?.get("action") || "All");
  const [riskLevel, setRiskLevel] = useState(searchParams?.get("risk_level") || "All");
  const [entityType, setEntityType] = useState(searchParams?.get("entity_type") || "");

  useEffect(() => {
    setDepartment(searchParams?.get("department") || "All");
    setAction(searchParams?.get("action") || "All");
    setRiskLevel(searchParams?.get("risk_level") || "All");
    setEntityType(searchParams?.get("entity_type") || "");
  }, [searchParams]);

  useEffect(() => {
    fetchDecisions({
      department: department === "All" ? undefined : department,
      action: action === "All" ? undefined : action,
      risk_level: riskLevel === "All" ? undefined : riskLevel,
      entity_type: entityType || undefined,
      limit: "50",
    })
      .then(setList)
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [department, action, riskLevel, entityType]);

  const riskColor = (score: number) => {
    if (score < 30) return "text-aegis-green";
    if (score < 60) return "text-aegis-yellow";
    if (score < 80) return "text-aegis-orange";
    return "text-aegis-red";
  };

  const actionBadge = (a: string) => {
    const map: Record<string, string> = {
      APPROVE: "border-aegis-green text-aegis-green",
      REDACT: "border-aegis-yellow text-aegis-yellow",
      BLOCK: "border-aegis-red text-aegis-red",
      ESCALATE: "border-aegis-orange text-aegis-orange",
      TRANSFORM: "border-aegis-purple text-aegis-purple",
    };
    return map[a] ?? "border-gray-500 text-gray-400";
  };

  const filterSummary =
    (department !== "All" ? `Dept: ${department}` : "") +
    (action !== "All" ? ` · ${action}` : "") +
    (entityType ? ` · Entity: ${entityType}` : "") ||
    null;

  return (
    <div className="space-y-6">
      <Card className="bg-aegis-card border border-[rgba(255,255,255,0.06)] rounded-[20px] shadow-card">
        <CardHeader>
          <CardTitle className="text-white">Decisions</CardTitle>
          {filterSummary && (
            <p className="text-sm text-[color:var(--aegis-text-muted)]">Showing: {filterSummary}</p>
          )}
          <div className="flex flex-wrap gap-4 pt-4">
            <Select value={department} onValueChange={(v) => setDepartment(v ?? "All")}>
              <SelectTrigger className="w-[140px] bg-[#111111] border border-[rgba(255,255,255,0.06)] rounded-xl text-sm text-[color:var(--aegis-text-muted)]">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                {DEPTS.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={action} onValueChange={(v) => setAction(v ?? "All")}>
              <SelectTrigger className="w-[140px] bg-[#111111] border border-[rgba(255,255,255,0.06)] rounded-xl text-sm text-[color:var(--aegis-text-muted)]">
                <SelectValue placeholder="Decision" />
              </SelectTrigger>
              <SelectContent>
                {ACTIONS.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={riskLevel} onValueChange={(v) => setRiskLevel(v ?? "All")}>
              <SelectTrigger className="w-[140px] bg-[#111111] border border-[rgba(255,255,255,0.06)] rounded-xl text-sm text-[color:var(--aegis-text-muted)]">
                <SelectValue placeholder="Risk level" />
              </SelectTrigger>
              <SelectContent>
                {RISK_LEVELS.map((r) => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-64 animate-pulse rounded bg-[rgba(255,255,255,0.02)]" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.02)]">
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Timestamp</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">User</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Prompt</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Entities</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Risk</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Decision</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Time</TableHead>
                  <TableHead className="text-[color:var(--aegis-text-muted)]">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((d) => (
                  <TableRow key={d.id} className="table-row">
                    <TableCell className="text-sm text-[color:var(--aegis-text-muted)]">
                      {d.timestamp ? format(new Date(d.timestamp), "MMM d, HH:mm") : "—"}
                    </TableCell>
                    <TableCell>
                      <span className="text-white">{d.user_name}</span>
                      <Badge variant="outline" className="ml-2 text-xs bg-[#141414] border border-[rgba(255,255,255,0.06)] text-[color:var(--aegis-text-muted)] rounded-full px-2 py-0.5">
                        {d.department}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate font-mono text-xs text-[color:var(--aegis-text-muted)]">
                      {d.prompt_preview || "—"}
                    </TableCell>
                    <TableCell>{d.entity_count ?? 0}</TableCell>
                    <TableCell className={`font-medium ${riskColor(d.risk_score ?? 0)}`}>{d.risk_score?.toFixed(0) ?? "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`${actionBadge(d.decision_action)} rounded-full px-3 py-1 text-xs`}
                      >
                        {d.decision_action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[color:var(--aegis-text-muted)]">
                      {d.processing_time_ms ?? "—"}ms
                    </TableCell>
                    <TableCell>
                      <Link href={`/receipt/${d.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="secondary-btn px-3 py-1.5 text-xs border border-[rgba(255,255,255,0.08)]"
                        >
                          <FileText className="mr-1 h-3 w-3" /> View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && list.length === 0 && (
            <p className="py-8 text-center text-[color:var(--aegis-text-muted)]">
              No decisions match the filters.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
