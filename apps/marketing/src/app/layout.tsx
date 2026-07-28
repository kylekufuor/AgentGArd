import type { Metadata } from "next";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";

/**
 * One text family for the whole site. Instrument Sans has a narrow,
 * slightly mechanical lowercase that holds up at 12px next to mono
 * and still has personality at display size.
 */
const sans = Instrument_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

/** Reserved for keys, IDs, code, and threat tokens. Nothing else. */
const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AgentGard: scan everything your agent loads",
  description:
    "One API call scans the user message plus the tools, skills, and MCP servers your agent loads at runtime. Eleven threat types. The pattern layer answers in under 5ms.",
  icons: { icon: "/brand/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen flex flex-col bg-ink-900 antialiased">
        <Nav />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
