import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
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
        // AEGIS legacy palette (kept for compatibility)
        "aegis-bg": "#0A0A0F",
        "aegis-surface": "#0d1020",
        "aegis-card": "#111827",
        "aegis-border": "#1e293b",
        "aegis-accent": "#6366f1",
        // Decision colors
        "aegis-approve": "#10B981",
        "aegis-redact": "#6366F1",
        "aegis-block": "#EF4444",
        "aegis-escalate": "#F97316",
        // Legacy
        "aegis-green": "#10b981",
        "aegis-yellow": "#f59e0b",
        "aegis-red": "#ef4444",
        "aegis-orange": "#f97316",
        "aegis-purple": "#8b5cf6",
        // New AEGIS fintech dashboard tokens
        aegis: {
          bg: "#0a0a0a",
          panel: "#111111",
          card: "#151515",
          elevated: "#1a1a1a",
          border: "rgba(255,255,255,0.06)",
          text: "#f5f5f5",
          muted: "#b0b0b0",
          soft: "#7c7c7c",
          orange: "#ff7a00",
          orangeBright: "#ff8a1f",
          orangeDeep: "#c85a00",
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      boxShadow: {
        card: "inset 0 1px 0 rgba(255,255,255,0.04), 0 18px 50px rgba(0,0,0,0.30)",
        orange: "0 12px 28px rgba(255,122,0,0.28)",
      },
      borderRadius: {
        xl2: "20px",
      },
      animation: {
        "spin-slow": "spin 3s linear infinite",
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "float": "float 3s ease-in-out infinite",
        "float-slow": "float 6s ease-in-out infinite",
        "slide-up": "slideUp 0.6s ease-out forwards",
        "slide-in-right": "slideInRight 0.6s ease-out forwards",
        "fade-in": "fadeIn 0.5s ease-out forwards",
        "scale-in": "scaleIn 0.4s ease-out forwards",
        "shimmer": "shimmer 2s infinite",
        "glow-pulse": "glowPulse 2s ease-in-out infinite",
        "live-dot": "liveDot 1.5s ease-in-out infinite",
        "receipt-enter": "receiptEnter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(30px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        slideInRight: {
          from: { opacity: "0", transform: "translateX(30px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        scaleIn: {
          from: { opacity: "0", transform: "scale(0.9)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        glowPulse: {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        liveDot: {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.4)", opacity: "0.7" },
        },
        receiptEnter: {
          from: { opacity: "0", transform: "scale(0.95) translateY(20px)" },
          to: { opacity: "1", transform: "scale(1) translateY(0)" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
export default config;
