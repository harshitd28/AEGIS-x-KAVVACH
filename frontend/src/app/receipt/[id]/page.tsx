"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchDecision, overrideDecision, type DecisionDetail } from "@/lib/api";
import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  Lightbulb,
  ArrowLeft,
  Loader2,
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
  const router = useRouter();
  const id = params?.id as string;
  const [data, setData] = useState<DecisionDetail | { error: string } | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [overriding, setOverriding] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchDecision(id).then(setData);
  }, [id]);

  const handleOverride = async (action: "APPROVE" | "BLOCK") => {
    if (!id || "error" in (data || {})) return;
    setOverriding(true);
    try {
      await overrideDecision(id, action);
      const updated = await fetchDecision(id);
      setData(updated);
      router.refresh();
    } finally {
      setOverriding(false);
    }
  };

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
  const scoreDisplay = Number.isFinite(score) ? `${(score as number).toFixed(1)}` : "0.0";
  const level = (risk.risk_level as string) || "NONE";
  const breakdown = (risk.breakdown as Record<string, { raw?: number; weighted?: number }>) || {};
  const cfg = ACTION_CONFIG[action] ?? ACTION_CONFIG.APPROVE;
  const Icon = cfg.icon;
  const showOverride = score >= 80;

  const promptAnalysis = (data.prompt_analysis || {}) as Record<string, any>;
  const entities = (promptAnalysis.detected_entities as { type: string }[]) || [];
  const entityTypes = Array.from(new Set(entities.map((e) => e.type))).join(", ") || "no PII entities";
  const entityCount = (promptAnalysis.entity_count as number) ?? entities.length ?? 0;
  const policiesMatched =
    ((data.policy_evaluation as Record<string, any>)?.policies_matched as { policy_name: string }[]) || [];
  const primaryPolicy = policiesMatched[0]?.policy_name;

  const baseRationale =
    (decision.rationale as string) ||
    (primaryPolicy
      ? `This request matched the ${primaryPolicy} policy with ${entityCount} ${entityCount === 1 ? "entity" : "entities"} detected (${entityTypes}).`
      : `This request was evaluated with risk score ${scoreDisplay}/100 (${level}) and ${entityCount} ${entityCount === 1 ? "detected entity" : "detected entities"} (${entityTypes}).`);

  const rationalePrefix =
    action === "BLOCK"
      ? "The prompt was BLOCKED because "
      : action === "REDACT"
        ? "The prompt was REDACTED because "
        : action === "ESCALATE"
          ? "The prompt was ESCALATED because "
          : "The prompt was APPROVED because ";

  const rationaleOverride = (decision.override_reason as string) || "";
  const rationale =
    rationaleOverride && rationaleOverride.trim().length > 0
      ? `${rationalePrefix}${rationaleOverride}`
      : `${rationalePrefix}${baseRationale}`;
  const isOverride = !!(decision as Record<string, unknown>).override_at;

  return (
    <div className="space-y-6">
      <div className={`rounded-xl p-6 ${cfg.bg} bg-opacity-20 border border-current/30`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Icon className="h-10 w-10 shrink-0" />
            <div>
              <h1 className="text-xl font-semibold tracking-tight">AEGIS Governance Receipt</h1>
              <p className="text-sm text-gray-500 mt-0.5">ID: {data.receipt_id}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="text-base px-4 py-1.5">{action}{isOverride ? " (overridden)" : ""}</Badge>
            {showOverride && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="border-aegis-green text-aegis-green hover:bg-aegis-green/20"
                disabled={overriding}
                onClick={() => handleOverride("APPROVE")}
              >
                {overriding ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1" />}
                Override → Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-aegis-red text-aegis-red hover:bg-aegis-red/20"
                disabled={overriding}
                onClick={() => handleOverride("BLOCK")}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Override → Block
              </Button>
            </div>
          )}
          </div>
        </div>
      </div>

      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader>
          <CardTitle className="text-base">Why was this allowed or blocked?</CardTitle>
          <CardDescription>Based on risk score, detected entities, and matched policies</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-gray-200 leading-relaxed">{rationale}</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-aegis-border bg-aegis-card">
          <CardHeader>
            <CardTitle>Risk assessment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center">
              <div
                className="h-32 w-32 rounded-full border-4 border-aegis-border"
                style={{
                  background: `conic-gradient(#10b981 0deg ${(score / 100) * 360}deg, #1e293b ${(score / 100) * 360}deg 360deg)`,
                }}
              />
              <p className="mt-3 text-2xl font-semibold text-white">
                {scoreDisplay}
                <span className="text-base text-gray-400"> / 100</span>
              </p>
              <p className="mt-1 text-sm text-gray-400 uppercase tracking-wide">{level}</p>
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
          <CardHeader><CardTitle>Decision details</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <ul className="list-disc pl-4 text-sm text-gray-400 space-y-1">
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
