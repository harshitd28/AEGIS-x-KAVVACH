/**
 * Backend API base URL. Set NEXT_PUBLIC_API_URL when deploying (e.g. https://api.yourdomain.com).
 */
export const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000";

/** Shape of a row from /api/dashboard/recent (logs / decision list). */
export type DecisionListItem = {
  id?: string;
  timestamp?: string;
  user_name?: string;
  department?: string;
  decision_action?: string;
  rationale?: string;
  override_reason?: string | null;
  risk_score?: number | null;
  risk_level?: string;
  entity_count?: number;
  processing_time_ms?: number | null;
  prompt_preview?: string;
};

/** API helpers for dashboard/logs. */
export const api = {
  recent(limit: number = 50): Promise<DecisionListItem[]> {
    return fetch(`${API_BASE}/api/dashboard/recent?limit=${Math.min(limit, 100)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => (Array.isArray(data) ? data : []));
  },
};
