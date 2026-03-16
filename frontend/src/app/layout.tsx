import type { Metadata } from "next";
import "./globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "AEGIS | AI Governance Proxy Hub",
  description: "Enterprise AI Governance & Compliance Platform — Real-time prompt interception, PII detection, and intelligent policy enforcement.",
  keywords: "AI governance, enterprise AI, data protection, PII detection, compliance, AI security",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="antialiased font-sans overflow-x-hidden bg-[color:var(--aegis-bg)] text-[color:var(--aegis-text)] transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}
