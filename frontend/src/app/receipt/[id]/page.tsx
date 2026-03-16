"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchDecision, type DecisionDetail } from "@/lib/api";
import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  Lightbulb,
  ArrowLeft,
} from "lucide-react";

const ACTION_CONFIG: Record<string, { bg: string; icon: React.ElementType }> = {
  APPROVE: { bg: "bg-aegis-green", icon: CheckCircle },
  REDACT: { bg: "bg-aegis-yellow", icon: AlertTriangle },
  BLOCK: { bg: "bg-aegis-red", icon: XCircle },
  ESCALATE: { bg: "bg-aegis-orange", icon: Clock },
  TRANSFORM: { bg: "bg-aegis-purple", icon: RefreshCw },
};

export default function ReceiptPage() {
  const params = useParams();
  const id = params?.id as string;
  const [data, setData] = useState<DecisionDetail | { error: string } | null>(null);
  const [showJson, setShowJson] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchDecision(id).then(setData);
  }, [id]);

  if (!data) return <div className="animate-pulse rounded bg-aegis-border/30 h-64" />;
  if ("error" in data) {
    return (
      <Card className="border-aegis-border bg-aegis-card">
        <CardContent className="pt-6">
          <p className="text-aegis-red">{data.error}</p>
          <Link href="/decisions"><Button variant="outline" className="mt-4">Back to Decisions</Button></Link>
        </CardContent>
      </Card>
    );
  }

  const decision = (data.decision || {}) as Record<string, unknown>;
  const action = (decision.action as string) || "APPROVE";
  const risk = (data.risk_assessment || {}) as Record<string, unknown>;
  const score = (risk.overall_score as number) ?? 0;
  const level = (risk.risk_level as string) || "NONE";
  const breakdown = (risk.breakdown as Record<string, { raw?: number; weighted?: number }>) || {};
  const cfg = ACTION_CONFIG[action] ?? ACTION_CONFIG.APPROVE;
  const Icon = cfg.icon;

  return (
    <div className="space-y-6">
      <div className={`rounded-lg p-6 ${cfg.bg} bg-opacity-20 border border-current/30`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Icon className="h-10 w-10" />
            <div>
              <h1 className="text-2xl font-bold">AEGIS GOVERNANCE RECEIPT</h1>
              <p className="text-sm opacity-90">Receipt ID: {data.receipt_id}</p>
            </div>
          </div>
          <Badge className="text-lg px-4 py-2">{action}</Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader><CardTitle>Risk Assessment</CardTitle></CardHeader>
          <CardContent>
            <div className="relative flex flex-col items-center">
              <div
                className="h-32 w-32 rounded-full border-4 border-aegis-border"
                style={{
                  background: `conic-gradient(#10b981 0deg ${(score / 100) * 360}deg, #1e293b ${(score / 100) * 360}deg 360deg)`,
                }}
              />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl font-bold">{score}</span>
              <p className="mt-2 text-gray-400">{level}</p>
            </div>
            <div className="mt-4 space-y-2">
              {Object.entries(breakdown).map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm">
                  <span className="text-gray-400">{k.replace(/_/g, " ")}</span>
                  <span>{typeof v === "object" && v && "weighted" in v ? (v.weighted ?? 0) : ""}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader><CardTitle>Decision Details</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-gray-300">{(decision.rationale as string) || ""}</p>
            <ul className="list-disc pl-4 text-sm text-gray-400">
              {((decision.factors as string[]) || []).map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
            {(decision.remediation_suggestion as string) && (
              <div className="flex gap-2 rounded-lg bg-aegis-border/30 p-3">
                <Lightbulb className="h-5 w-5 shrink text-aegis-yellow" />
                <p className="text-sm text-gray-300">{decision.remediation_suggestion as string}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {((decision.policy_references as string[]) || []).map((p) => (
                <Badge key={p} variant="outline" className="border-aegis-border">{p}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader><CardTitle>Detected Entities</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-aegis-border text-left text-gray-400">
                  <th className="p-2">#</th>
                  <th className="p-2">Type</th>
                  <th className="p-2">Preview</th>
                  <th className="p-2">Confidence</th>
                  <th className="p-2">Method</th>
                  <th className="p-2">Severity</th>
                </tr>
              </thead>
              <tbody>
                {((data.prompt_analysis as Record<string, unknown>)?.detected_entities as { type: string; value_preview: string; confidence: number; detection_method: string; severity: number }[])?.map((e, i) => (
                  <tr key={i} className="border-b border-aegis-border/50">
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2">{e.type}</td>
                    <td className="p-2 font-mono text-gray-500">{e.value_preview}</td>
                    <td className="p-2">{e.confidence}</td>
                    <td className="p-2">{e.detection_method}</td>
                    <td className="p-2">{e.severity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader><CardTitle>Audit Metadata</CardTitle></CardHeader>
        <CardContent>
          <pre className="text-xs text-gray-400">
            {JSON.stringify(data.audit_metadata, null, 2)}
          </pre>
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button variant="outline" onClick={() => setShowJson(!showJson)} className="border-aegis-border">
          {showJson ? "Hide" : "View"} JSON
        </Button>
        <Link href="/decisions">
          <Button variant="outline" className="border-aegis-border">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Decisions
          </Button>
        </Link>
      </div>
      {showJson && (
        <Card className="border-aegis-border bg-aegis-card">
          <CardContent className="pt-6">
            <pre className="max-h-96 overflow-auto rounded bg-aegis-bg p-4 text-xs text-gray-300">
              {JSON.stringify(data, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
