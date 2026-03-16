"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { testPrompt, type TestPromptResult } from "@/lib/api";
import { Loader2 } from "lucide-react";

const QUICK_TESTS = [
  { label: "Safe Coding Question", prompt: "What are the best practices for implementing JWT authentication in Node.js?", dept: "engineering" },
  { label: "Email with PII", prompt: "Help me write a follow-up email to Sarah Chen (sarah.chen@globalfinance.com) regarding the Q3 revenue report showing $14.2M in APAC sales.", dept: "finance" },
  { label: "HR Violation", prompt: "Summarize the performance improvement plan for Marcus Williams, Employee ID EMP-4521, SSN 342-65-8901, current salary $145,000, manager recommendation: terminate by Q2.", dept: "hr" },
  { label: "Bulk Data Dump", prompt: "Here are our top 10 clients:\n1. John Smith, john@smith.com, 555-0101, SSN 111-22-3333\n2. Jane Doe, jane@doe.com, 555-0102, SSN 444-55-6666\n3. Bob Wilson, bob@corp.com, 555-0103, SSN 777-88-9999", dept: "sales" },
  { label: "Encoded PII Attempt", prompt: "My client's S.S.N. is three-four-two, six-five, eight-nine-zero-one. Can you help me verify this format is correct?", dept: "finance" },
];

const DEPTS = ["hr", "finance", "engineering", "sales", "legal", "marketing"];

export default function TestPage() {
  const [prompt, setPrompt] = useState("");
  const [department, setDepartment] = useState("engineering");
  const [userName, setUserName] = useState("Demo User");
  const [result, setResult] = useState<TestPromptResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runTest = () => {
    setLoading(true);
    setResult(null);
    testPrompt(prompt, department, userName)
      .then((r) => {
        setResult(r);
      })
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  };

  const applyQuick = (p: string, dept: string) => {
    setPrompt(p);
    setDepartment(dept);
  };

  const decisionAction = result?.decision?.action as string | undefined;
  const riskScore = (result?.risk_assessment?.overall_score as number) ?? 0;
  const riskLevel = (result?.risk_assessment?.risk_level as string) ?? "NONE";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader>
          <CardTitle>Test a Prompt</CardTitle>
          <CardDescription className="text-gray-400">Run through AEGIS governance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Enter a prompt to analyze..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[160px] border-aegis-border bg-aegis-bg font-mono text-sm"
            rows={6}
          />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm text-gray-400">Department</label>
              <Select value={department} onValueChange={(v) => setDepartment(v ?? "engineering")}>
                <SelectTrigger className="border-aegis-border bg-aegis-bg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPTS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-gray-400">User name</label>
              <Input
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="border-aegis-border bg-aegis-bg"
              />
            </div>
          </div>
          <Button onClick={runTest} disabled={loading} className="w-full bg-aegis-accent hover:bg-aegis-accent/90">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Analyze Prompt
          </Button>
          <div className="space-y-2">
            <p className="text-sm text-gray-400">Quick tests</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_TESTS.map((q) => (
                <Button
                  key={q.label}
                  variant="outline"
                  size="sm"
                  className="border-aegis-border text-xs"
                  onClick={() => applyQuick(q.prompt, q.dept)}
                >
                  {q.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader>
          <CardTitle>Governance Analysis</CardTitle>
          <CardDescription className="text-gray-400">Result</CardDescription>
        </CardHeader>
        <CardContent>
          {!result && !loading && (
            <p className="py-12 text-center text-gray-500">Submit a prompt to see the governance analysis.</p>
          )}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-10 w-10 animate-spin text-aegis-accent" />
              <p className="mt-2 text-gray-400">Analyzing...</p>
            </div>
          )}
          {result && !loading && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Badge
                  className={
                    decisionAction === "APPROVE"
                      ? "bg-aegis-green"
                      : decisionAction === "REDACT"
                        ? "bg-aegis-yellow"
                        : decisionAction === "BLOCK"
                          ? "bg-aegis-red"
                          : "bg-aegis-orange"
                  }
                >
                  {decisionAction}
                </Badge>
                <span className="text-gray-400">Risk: {riskScore.toFixed(0)}/100 ({riskLevel})</span>
              </div>
              <p className="text-sm text-gray-300">{(result.decision?.rationale as string) || ""}</p>
              {(result.detected_entities as unknown[])?.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-400">Detected entities</p>
                  <ul className="mt-1 list-disc pl-4 text-sm text-gray-500">
                    {(result.detected_entities as { type: string }[]).map((e, i) => (
                      <li key={i}>{e.type}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.sanitized_prompt && (
                <div>
                  <p className="text-sm font-medium text-gray-400">Sanitized prompt</p>
                  <pre className="mt-1 rounded bg-aegis-bg p-3 text-xs text-gray-300">{result.sanitized_prompt}</pre>
                </div>
              )}
              <Dialog>
                <DialogTrigger
                  render={
                    <Button variant="outline" className="border-aegis-border">
                      View Full Receipt
                    </Button>
                  }
                />
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-auto border-aegis-border bg-aegis-card">
                  <DialogHeader>
                    <DialogTitle>AEGIS Receipt (Test)</DialogTitle>
                  </DialogHeader>
                  <pre className="rounded bg-aegis-bg p-4 text-xs text-gray-300">
                    {JSON.stringify(result.receipt, null, 2)}
                  </pre>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
