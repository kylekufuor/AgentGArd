"use client";

import { useState } from "react";
import type { ScanRow } from "./types";

type Props = {
  scan: ScanRow | null;
  onClose: () => void;
  onShare: (scan: ScanRow) => void;
};

function HighlightedInput({ input, segment }: { input: string; segment: string | null }) {
  if (!segment) return <>{input}</>;
  const idx = input.toLowerCase().indexOf(segment.toLowerCase());
  if (idx === -1) return <>{input}</>;
  return (
    <>
      {input.slice(0, idx)}
      <mark style={{ background: "rgba(220,38,38,0.2)", borderRadius: 2, padding: "0 3px", color: "#DC2626" }}>
        {input.slice(idx, idx + segment.length)}
      </mark>
      {input.slice(idx + segment.length)}
    </>
  );
}

export function ScanDetailDrawer({ scan, onClose, onShare }: Props) {
  const [copied, setCopied] = useState(false);

  const open = scan !== null;
  const flagged = scan ? !scan.safe : false;

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div onClick={onClose} style={{
          position: "fixed", inset: 0, zIndex: 49,
          background: "rgba(0,0,0,0.3)",
        }} />
      )}

      {/* Drawer */}
      <div style={{
        position: "fixed", right: 16, top: 80,
        width: 420, height: "calc(100vh - 96px)",
        background: "var(--bg-page-solid)", border: "1px solid var(--border-strong-glass)", boxShadow: "var(--shadow-hero)",
        borderRadius: 12, overflowY: "auto", zIndex: 50,
        transform: open ? "translateX(0)" : "translateX(calc(100% + 20px))",
        transition: "transform 300ms ease",
      }}>
        {scan && (
          <>
            {/* Header */}
            <div style={{
              padding: "14px 18px", borderBottom: "1px solid var(--border-card-glass)",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              position: "sticky", top: 0, background: "var(--bg-page-solid)", zIndex: 1,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  padding: "3px 10px", borderRadius: 5, fontSize: "var(--text-label)", fontWeight: 600, textTransform: "uppercase",
                  ...(flagged
                    ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                    : { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }),
                }}>{flagged ? "Flagged" : "Safe"}</span>
                <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)", fontFamily: "var(--font-mono), monospace" }}>{scan.id.slice(0, 14)}</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => onShare(scan)} style={{
                  display: "flex", alignItems: "center", gap: 6, background: "rgba(246,130,31,0.1)",
                  border: "1px solid rgba(246,130,31,0.25)", color: "#F6821F", fontSize: "var(--text-meta)",
                  padding: "0 12px", height: 30, borderRadius: 6, cursor: "pointer",
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                  Share
                </button>
                <button onClick={onClose} style={{
                  width: 28, height: 28, borderRadius: 6, background: "var(--btn-secondary-bg)",
                  border: "1px solid var(--border-card-glass)", display: "flex", alignItems: "center",
                  justifyContent: "center", cursor: "pointer",
                }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="3" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: 20 }}>
              {/* Input */}
              <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Input</div>
              <div style={{
                background: flagged ? "rgba(220,38,38,0.04)" : "var(--bg-subtle-glass)",
                border: flagged ? "1px solid rgba(220,38,38,0.1)" : "1px solid var(--border-card-glass)",
                borderRadius: 8, padding: "10px 12px", fontSize: "var(--text-meta)", color: "var(--text-heading)",
                fontFamily: "var(--font-mono), monospace", lineHeight: 1.6, marginBottom: 16,
                wordBreak: "break-word", whiteSpace: "pre-wrap",
              }}>
                &ldquo;<HighlightedInput input={scan.input} segment={scan.flaggedSegment} />&rdquo;
              </div>

              {/* Detection grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Verdict</div>
                  <span style={{
                    fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase",
                    ...(flagged
                      ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                      : { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }),
                  }}>{flagged ? "Flagged" : "Safe"}</span>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Threat</div>
                  {scan.threats.length > 0 ? (
                    <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", padding: "2px 8px", borderRadius: 4, background: "rgba(220,38,38,0.07)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626" }}>{scan.threats[0]}</span>
                  ) : (
                    <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>&mdash;</span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Layer</div>
                  <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", padding: "2px 8px", borderRadius: 4, background: "var(--bg-hover-glass)", border: "1px solid var(--border-input-glass)", color: "var(--text-secondary)" }}>{scan.detectionLayer}</span>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Latency</div>
                  <div style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "#16A34A", fontFamily: "var(--font-mono), monospace" }}>{scan.latencyMs}<span style={{ fontSize: "var(--text-label)" }}>ms</span></div>
                </div>
              </div>

              {/* Confidence */}
              <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Confidence</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <div style={{ height: 4, background: "var(--usage-bar-track)", borderRadius: 2, flex: 1, overflow: "hidden" }}>
                  <div style={{ width: `${scan.confidence * 100}%`, height: "100%", background: flagged ? "#DC2626" : "#16A34A", borderRadius: 2 }} />
                </div>
                <span style={{ fontSize: "var(--text-meta)", color: flagged ? "#DC2626" : "#16A34A", fontFamily: "var(--font-mono), monospace", fontWeight: 600 }}>{scan.confidence.toFixed(2)}</span>
              </div>
              <div style={{ fontSize: "var(--text-label)", color: "var(--text-ghost)", marginBottom: 16 }}>
                {scan.confidence >= 0.9 ? "Above 0.90 — LLM fallback not needed" : "Below 0.90 — LLM verification used"}
              </div>

              <div style={{ height: 1, background: "var(--divider-line)", margin: "12px 0" }} />

              {/* Metadata */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Scan ID</div>
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace" }}>{scan.id}</div>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Timestamp</div>
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace" }}>{new Date(scan.createdAt).toLocaleString()}</div>
                </div>
              </div>

              <div style={{ height: 1, background: "var(--divider-line)", margin: "12px 0" }} />

              {/* Permalink */}
              <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Permalink</div>
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                background: "var(--bg-subtle-glass)", border: "1px solid var(--border-card-glass)",
                borderRadius: 8, padding: "8px 12px", marginBottom: 12,
              }}>
                <code style={{ flex: 1, fontSize: "var(--text-label)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {typeof window !== "undefined" ? `${window.location.origin}/scan/${scan.id}` : `/scan/${scan.id}`}
                </code>
                <button onClick={async () => {
                  await navigator.clipboard.writeText(`${window.location.origin}/scan/${scan.id}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }} style={{
                  fontSize: "var(--text-label)", color: copied ? "#16A34A" : "#F6821F", background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.25)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", flexShrink: 0,
                }}>{copied ? "Copied!" : "Copy"}</button>
              </div>

              {/* Generate Share Image */}
              <button onClick={() => onShare(scan)} style={{
                width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                background: "rgba(246,130,31,0.08)", border: "1px solid rgba(246,130,31,0.2)",
                color: "#F6821F", fontSize: "var(--text-meta)", fontWeight: 500, padding: 10, borderRadius: 8, cursor: "pointer",
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                </svg>
                Generate Share Image
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
