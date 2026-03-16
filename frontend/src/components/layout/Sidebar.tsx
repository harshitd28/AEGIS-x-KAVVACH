"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileCheck,
  FlaskConical,
  Shield,
  Bug,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/decisions", label: "Decisions", icon: FileCheck },
  { href: "/test", label: "Test Prompt", icon: FlaskConical },
  { href: "/policies", label: "Policies", icon: Shield },
  { href: "/redteam", label: "Red Team", icon: Bug },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 z-30 h-screen w-[260px] border-r border-aegis-border bg-aegis-card">
      <div className="flex h-full flex-col">
        <div className="p-4">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-aegis-accent" />
            <div>
              <span className="font-bold text-white">AEGIS</span>
              <p className="text-xs text-gray-400">AI Governance</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-2">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "border-l-4 border-aegis-accent bg-aegis-border/50 text-white"
                    : "text-gray-400 hover:bg-aegis-border/30 hover:text-gray-200"
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-aegis-border p-3">
          <div className="flex items-center gap-2 text-gray-500">
            <Settings className="h-4 w-4" />
            <span className="text-xs">Settings</span>
          </div>
          <p className="mt-1 text-xs text-gray-500">v1.0.0</p>
          <span className="mt-1 inline-block rounded bg-aegis-border px-2 py-0.5 text-xs text-gray-400">
            Hackathon Demo
          </span>
        </div>
      </div>
    </aside>
  );
}
