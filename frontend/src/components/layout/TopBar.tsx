"use client";

import { User } from "lucide-react";

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/decisions": "Decisions",
  "/test": "Test Prompt",
  "/policies": "Policies",
  "/redteam": "Red Team",
};

export function TopBar({ pathname = "/" }: { pathname?: string }) {
  const title = pathname in titles ? titles[pathname] : pathname.startsWith("/receipt") ? "Decision Receipt" : "AEGIS";
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-aegis-border bg-aegis-card/80 px-6 backdrop-blur">
      <h1 className="text-lg font-semibold text-white">{title}</h1>
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-2 rounded-full border border-aegis-border bg-aegis-green/10 px-3 py-1 text-xs text-aegis-green">
          <span className="h-2 w-2 rounded-full bg-aegis-green" />
          System Active
        </span>
        <span className="rounded bg-aegis-border px-2 py-1 text-xs text-gray-400">SOC2 Mode</span>
        <div className="flex items-center gap-2 rounded-lg border border-aegis-border px-3 py-1.5">
          <User className="h-4 w-4 text-gray-400" />
          <div className="text-sm">
            <span className="font-medium text-white">Admin</span>
            <span className="ml-1 text-xs text-gray-400">Security Ops</span>
          </div>
        </div>
      </div>
    </header>
  );
}
