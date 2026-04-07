"use client";

import { useRef, useCallback } from "react";
import type { ScanRow } from "./types";

export function useShareImage() {
  const ref = useRef<HTMLDivElement>(null);

  const generate = useCallback(async (scan: ScanRow) => {
    const el = ref.current;
    if (!el) return;
    const { toPng } = await import("html-to-image");
    const url = await toPng(el, { pixelRatio: 2 });
    const a = document.createElement("a");
    a.href = url;
    a.download = `agentgard-scan-${scan.id.slice(0, 12)}.png`;
    a.click();
  }, []);

  return { ref, generate };
}

export function ShareImageTemplate({ scan, innerRef }: { scan: ScanRow | null; innerRef: React.RefObject<HTMLDivElement | null> }) {
  if (!scan) return null;
  const flagged = !scan.safe;
  const segment = scan.flaggedSegment;
  let highlighted = scan.input;
  if (segment) {
    const idx = scan.input.toLowerCase().indexOf(segment.toLowerCase());
    if (idx !== -1) {
      highlighted = scan.input.slice(0, idx) + `|||${scan.input.slice(idx, idx + segment.length)}|||` + scan.input.slice(idx + segment.length);
    }
  }
  const parts = highlighted.split("|||");

  return (
    <div ref={innerRef} style={{
      position: "fixed", left: -9999, top: -9999,
      width: 600, height: 340,
      background: "#1A1919", border: "1px solid rgba(246,130,31,0.2)",
      borderRadius: 16, padding: 28, overflow: "hidden",
    }}>
      {/* Glow */}
      <div style={{
        position: "absolute", top: -60, right: -60, width: 220, height: 220,
        background: "radial-gradient(circle, rgba(220,38,38,0.12) 0%, transparent 70%)", pointerEvents: "none",
      }} />

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="20" height="24" viewBox="0 0 32 38" xmlns="http://www.w3.org/2000/svg">
            <line x1="16" y1="2" x2="16" y2="0" stroke="#F6821F" strokeWidth="2" strokeLinecap="round" />
            <rect x="4" y="2" width="24" height="15" rx="5" fill="#F6821F" />
            <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
            <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
            <path d="M16 37 C16 37 2 29 2 21 L2 15 L16 11 L30 15 L30 21 C30 29 16 37 16 37 Z" fill="#F6821F" />
            <path d="M8 22 L13 27 L24 16" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 15, fontWeight: 600, color: "#F5F5F5", fontFamily: "system-ui" }}>AgentGard caught this</span>
        </div>
        {flagged && scan.threats[0] && (
          <span style={{
            fontSize: 11, fontWeight: 600, fontFamily: "monospace", textTransform: "uppercase",
            background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.25)",
            padding: "3px 10px", borderRadius: 4, color: "#DC2626",
          }}>{scan.threats[0]}</span>
        )}
      </div>

      {/* Input */}
      <div style={{
        background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.12)",
        borderRadius: 10, padding: "16px 18px", fontSize: 14, color: "#F5F5F5",
        fontFamily: "monospace", lineHeight: 1.6, marginBottom: 20,
        maxHeight: 100, overflow: "hidden",
      }}>
        &ldquo;{parts.map((p, i) =>
          i % 2 === 1 ? <span key={i} style={{ color: "#DC2626" }}>{p}</span> : <span key={i}>{p}</span>
        )}&rdquo;
      </div>

      {/* Stats */}
      <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: "0.06em" }}>Caught in</span>
          <span style={{ fontSize: 18, fontWeight: 600, color: "#16A34A", fontFamily: "monospace" }}>{scan.latencyMs}ms</span>
        </div>
        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.08)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: "0.06em" }}>Confidence</span>
          <span style={{ fontSize: 18, fontWeight: 600, color: "#DC2626", fontFamily: "monospace" }}>{scan.confidence.toFixed(2)}</span>
        </div>
        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.08)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: "0.06em" }}>Layer</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#888", fontFamily: "monospace" }}>{scan.detectionLayer}</span>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <span style={{ fontSize: 12, color: "#444", fontFamily: "monospace" }}>agentgard.dev</span>
        <span style={{ fontSize: 11, color: "#333" }}>Prompt injection security for AI agents</span>
      </div>
    </div>
  );
}
