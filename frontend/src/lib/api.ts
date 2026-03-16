/**
 * Backend API base URL. Set NEXT_PUBLIC_API_URL when deploying (e.g. https://api.yourdomain.com).
 */
export const API_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8000";
