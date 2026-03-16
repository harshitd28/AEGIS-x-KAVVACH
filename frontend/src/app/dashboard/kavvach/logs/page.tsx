"use client";

import { LogsView } from "@/app/kavvach/logs/LogsView";

export default function DashboardKavvachLogsPage() {
  return <LogsView backHref="/dashboard/kavvach" backLabel="Back to Kavvach" />;
}
