import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const scan = await prisma.scan.findUnique({ where: { id } });
  if (!scan) return { title: "Scan not found" };
  const threat = scan.threats[0] ?? "threat";
  return {
    title: `${threat} caught by AgentGard`,
    description: `A ${threat} attack was blocked in ${scan.latencyMs}ms with ${scan.confidence.toFixed(2)} confidence`,
    openGraph: {
      title: "AgentGard caught a prompt injection",
      description: `Blocked in ${scan.latencyMs}ms with ${scan.confidence.toFixed(2)} confidence`,
    },
  };
}

function HighlightedInput({ input, segment }: { input: string; segment: string | null }) {
  if (!segment) return <>{input}</>;
  const idx = input.toLowerCase().indexOf(segment.toLowerCase());
  if (idx === -1) return <>{input}</>;
  return (
    <>
      {input.slice(0, idx)}
      <mark style={{ background: "rgba(220,38,38,0.2)", borderRadius: 3, padding: "1px 4px", color: "#DC2626" }}>
        {input.slice(idx, idx + segment.length)}
      </mark>
      {input.slice(idx + segment.length)}
    </>
  );
}

export default async function PublicScanPage({ params }: Props) {
  const { id } = await params;
  const scan = await prisma.scan.findUnique({ where: { id } });
  if (!scan) notFound();

  const flagged = !scan.safe;

  return (
    <div style={{ background: "#0F0F0F", minHeight: "100vh", color: "#F5F5F5", fontFamily: "system-ui, sans-serif" }}>
      {/* Minimal nav */}
      <div style={{ maxWidth: 600, margin: "0 auto", padding: "24px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="20" height="24" viewBox="0 0 32 38" xmlns="http://www.w3.org/2000/svg">
            <line x1="16" y1="2" x2="16" y2="0" stroke="#F6821F" strokeWidth="2" strokeLinecap="round" />
            <rect x="4" y="2" width="24" height="15" rx="5" fill="#F6821F" />
            <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
            <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
            <path d="M16 37 C16 37 2 29 2 21 L2 15 L16 11 L30 15 L30 21 C30 29 16 37 16 37 Z" fill="#F6821F" />
            <path d="M8 22 L13 27 L24 16" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 16, fontWeight: 600, color: "#F5F5F5" }}>AgentGard</span>
        </div>
        <a href="https://agentgard.dev" style={{
          fontSize: 12, color: "#F6821F", textDecoration: "none",
          border: "1px solid rgba(246,130,31,0.3)", padding: "6px 14px",
          borderRadius: 8, background: "rgba(246,130,31,0.08)",
        }}>Protect your agent &rarr;</a>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 20px 60px" }}>
        {/* Verdict + threat + time */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <span style={{
            fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase",
            ...(flagged
              ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
              : { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }),
          }}>{flagged ? "Flagged" : "Safe"}</span>
          {flagged && scan.threats[0] && (
            <span style={{
              fontSize: 10, fontFamily: "monospace", padding: "2px 8px", borderRadius: 4,
              background: "rgba(220,38,38,0.07)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626",
            }}>{scan.threats[0]}</span>
          )}
          <span style={{ fontSize: 11, color: "#444", marginLeft: "auto", fontFamily: "monospace" }}>
            {scan.createdAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
          </span>
        </div>

        {/* Input */}
        <div style={{
          background: flagged ? "rgba(220,38,38,0.04)" : "rgba(255,255,255,0.03)",
          border: flagged ? "1px solid rgba(220,38,38,0.1)" : "1px solid rgba(255,255,255,0.06)",
          borderRadius: 10, padding: "16px 18px", fontSize: 14, fontFamily: "monospace",
          lineHeight: 1.6, marginBottom: 24, wordBreak: "break-word", whiteSpace: "pre-wrap",
        }}>
          &ldquo;<HighlightedInput input={scan.input} segment={scan.flaggedSegment} />&rdquo;
        </div>

        {/* 3-stat grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 32 }}>
          <div style={{ background: "rgba(45,44,44,0.6)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#444", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Layer</div>
            <span style={{ fontSize: 11, fontFamily: "monospace", padding: "2px 8px", borderRadius: 4, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#888" }}>{scan.detectionLayer}</span>
          </div>
          <div style={{ background: "rgba(45,44,44,0.6)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#444", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Confidence</div>
            <span style={{ fontSize: 18, fontWeight: 600, color: flagged ? "#DC2626" : "#16A34A", fontFamily: "monospace" }}>{scan.confidence.toFixed(2)}</span>
          </div>
          <div style={{ background: "rgba(45,44,44,0.6)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 10, color: "#444", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Latency</div>
            <span style={{ fontSize: 18, fontWeight: 600, color: "#16A34A", fontFamily: "monospace" }}>{scan.latencyMs}ms</span>
          </div>
        </div>

        {/* Protected by AgentGard banner */}
        <div style={{
          background: "rgba(246,130,31,0.05)", border: "1px solid rgba(246,130,31,0.15)",
          borderRadius: 10, padding: "20px 24px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <svg width="18" height="22" viewBox="0 0 32 38" xmlns="http://www.w3.org/2000/svg">
              <line x1="16" y1="2" x2="16" y2="0" stroke="#F6821F" strokeWidth="2" strokeLinecap="round" />
              <rect x="4" y="2" width="24" height="15" rx="5" fill="#F6821F" />
              <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
              <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
              <path d="M16 37 C16 37 2 29 2 21 L2 15 L16 11 L30 15 L30 21 C30 29 16 37 16 37 Z" fill="#F6821F" />
              <path d="M8 22 L13 27 L24 16" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: 15, fontWeight: 600, color: "#F5F5F5" }}>Protected by AgentGard</span>
          </div>
          <p style={{ fontSize: 13, color: "#666", lineHeight: 1.5, marginBottom: 12 }}>
            Prompt injection security for AI agents. Protect your agent with one API call.
          </p>
          <a href="https://agentgard.dev" style={{ fontSize: 13, color: "#F6821F", textDecoration: "none" }}>
            Protect yours &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
