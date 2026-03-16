"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
const ACTIONS = ["All", "APPROVE", "REDACT", "BLOCK", "ESCALATE", "TRANSFORM"];
const RISK_LEVELS = ["All", "NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function DecisionsPage() {
  const [list, setList] = useState<DecisionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [department, setDepartment] = useState("All");
  const [action, setAction] = useState("All");
  const [riskLevel, setRiskLevel] = useState("All");

  useEffect(() => {
    fetchDecisions({
      department: department === "All" ? undefined : department,
      action: action === "All" ? undefined : action,
      risk_level: riskLevel === "All" ? undefined : riskLevel,
      limit: 50,
    })
      .then(setList)
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [department, action, riskLevel]);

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

  return (
    <div className="space-y-6">
      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader>
          <CardTitle>Decisions</CardTitle>
          <div className="flex flex-wrap gap-4 pt-4">
            <Select value={department} onValueChange={(v) => setDepartment(v ?? "All")}>
              <SelectTrigger className="w-[140px] border-aegis-border bg-aegis-bg">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                {DEPTS.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={action} onValueChange={(v) => setAction(v ?? "All")}>
              <SelectTrigger className="w-[140px] border-aegis-border bg-aegis-bg">
                <SelectValue placeholder="Decision" />
              </SelectTrigger>
              <SelectContent>
                {ACTIONS.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={riskLevel} onValueChange={(v) => setRiskLevel(v ?? "All")}>
              <SelectTrigger className="w-[140px] border-aegis-border bg-aegis-bg">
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
            <div className="h-64 animate-pulse rounded bg-aegis-border/30" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-aegis-border hover:bg-transparent">
                  <TableHead className="text-gray-400">Timestamp</TableHead>
                  <TableHead className="text-gray-400">User</TableHead>
                  <TableHead className="text-gray-400">Prompt</TableHead>
                  <TableHead className="text-gray-400">Entities</TableHead>
                  <TableHead className="text-gray-400">Risk</TableHead>
                  <TableHead className="text-gray-400">Decision</TableHead>
                  <TableHead className="text-gray-400">Time</TableHead>
                  <TableHead className="text-gray-400">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((d) => (
                  <TableRow key={d.id} className="border-aegis-border">
                    <TableCell className="text-sm text-gray-300">
                      {d.timestamp ? format(new Date(d.timestamp), "MMM d, HH:mm") : "—"}
                    </TableCell>
                    <TableCell>
                      <span className="text-gray-200">{d.user_name}</span>
                      <Badge variant="outline" className="ml-2 border-aegis-border text-xs">{d.department}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate font-mono text-xs text-gray-500">{d.prompt_preview || "—"}</TableCell>
                    <TableCell>{d.entity_count ?? 0}</TableCell>
                    <TableCell className={`font-medium ${riskColor(d.risk_score ?? 0)}`}>{d.risk_score?.toFixed(0) ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={actionBadge(d.decision_action)}>{d.decision_action}</Badge>
                    </TableCell>
                    <TableCell className="text-gray-500">{d.processing_time_ms ?? "—"}ms</TableCell>
                    <TableCell>
                      <Link href={`/receipt/${d.id}`}>
                        <Button variant="outline" size="sm" className="border-aegis-border">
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
            <p className="py-8 text-center text-gray-500">No decisions match the filters.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
