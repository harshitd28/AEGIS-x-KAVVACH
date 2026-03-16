import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        "aegis-bg": "#0a0e1a",
        "aegis-card": "#111827",
        "aegis-border": "#1e293b",
        "aegis-accent": "#3b82f6",
        "aegis-green": "#10b981",
        "aegis-yellow": "#f59e0b",
        "aegis-red": "#ef4444",
        "aegis-orange": "#f97316",
        "aegis-purple": "#8b5cf6",
      },
    },
  },
  plugins: [],
};
export default config;
