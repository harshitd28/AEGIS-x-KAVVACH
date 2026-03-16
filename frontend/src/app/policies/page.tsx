"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchPolicies, type Policy } from "@/lib/api";

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPolicies()
      .then(setPolicies)
      .catch(() => setPolicies([]))
      .finally(() => setLoading(false));
  }, []);

  const byDept = (d: string) => policies.filter((p) => (d === "All" ? true : d === "Global" ? p.department === "*" : p.department === d));
  const deptTabs = ["All", "Global", "hr", "finance", "engineering"];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Governance Policies</h2>
        <p className="text-gray-400">Department-specific AI usage policies and rules</p>
      </div>

      <Tabs defaultValue="All" className="w-full">
        <TabsList className="border border-aegis-border bg-aegis-card">
          {deptTabs.map((d) => (
            <TabsTrigger key={d} value={d} className="data-[state=active]:bg-aegis-accent data-[state=active]:text-white">
              {d}
            </TabsTrigger>
          ))}
        </TabsList>
        {deptTabs.map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-6">
            {loading ? (
              <div className="h-48 animate-pulse rounded bg-aegis-border/30" />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {byDept(tab).map((p) => (
                  <Card key={p.id} className="border-aegis-border bg-aegis-card">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-base">{p.name}</CardTitle>
                        <Badge variant="outline" className={p.department === "*" ? "border-gray-500" : "border-aegis-accent"}>
                          {p.department === "*" ? "Global" : p.department}
                        </Badge>
                      </div>
                      <Badge
                        className={
                          p.severity === "CRITICAL"
                            ? "bg-aegis-red"
                            : p.severity === "HIGH"
                              ? "bg-aegis-orange"
                              : "bg-aegis-yellow"
                        }
                      >
                        {p.severity}
                      </Badge>
                      <Badge variant="outline" className="ml-2 border-aegis-border">{p.action}</Badge>
                    </CardHeader>
                    <CardContent className="text-sm text-gray-400">
                      <p>{p.description}</p>
                      <ul className="mt-2 list-disc pl-4">
                        {(p.rules as { type: string; entity_type?: string; keywords?: string[]; threshold?: number }[])?.map((r, i) => (
                          <li key={i}>
                            {r.type === "entity_present" && `Triggers when ${r.entity_type} is detected`}
                            {r.type === "keyword_match" && `Triggers on keywords: ${(r.keywords || []).join(", ")}`}
                            {r.type === "entity_count_exceeds" && `Triggers when more than ${r.threshold} entities detected`}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Card className="border-aegis-border bg-aegis-card">
        <CardHeader>
          <CardTitle>Policy Coverage Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-aegis-border text-left text-gray-400">
                <th className="p-2">Department</th>
                <th className="p-2">Total Policies</th>
                <th className="p-2">BLOCK</th>
                <th className="p-2">REDACT</th>
                <th className="p-2">ESCALATE</th>
              </tr>
            </thead>
            <tbody>
              {["*", "hr", "finance", "engineering"].map((dept) => {
                const list = policies.filter((p) => p.department === dept);
                const block = list.filter((p) => p.action === "BLOCK").length;
                const redact = list.filter((p) => p.action === "REDACT").length;
                const escalate = list.filter((p) => p.action === "ESCALATE").length;
                return (
                  <tr key={dept} className="border-b border-aegis-border/50">
                    <td className="p-2 font-medium">{dept === "*" ? "Global" : dept}</td>
                    <td className="p-2">{list.length}</td>
                    <td className="p-2">{block}</td>
                    <td className="p-2">{redact}</td>
                    <td className="p-2">{escalate}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
