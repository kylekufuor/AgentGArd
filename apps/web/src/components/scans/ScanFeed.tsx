"use client";

import type { ScanRow } from "./types";

type Props = {
  scans: ScanRow[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (p: number) => void;
  onCardClick: (scan: ScanRow) => void;
  onShare: (scan: ScanRow) => void;
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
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

export function ScanFeed({ scans, page, totalPages, total, onPageChange, onCardClick, onShare }: Props) {
  const start = (page - 1) * 25 + 1;
  const end = Math.min(page * 25, total);

  return (
    <div>
      {scans.map((s) => {
        if (!s.safe) {
          return (
            <div key={s.id} onClick={() => onCardClick(s)} style={{
              background: "var(--bg-card-glass-strong)", border: "1px solid rgba(220,38,38,0.2)",
              borderLeft: "3px solid #DC2626", borderRadius: 12, padding: "18px 20px",
              marginBottom: 10, cursor: "pointer", transition: "all 150ms", position: "relative",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }}>Flagged</span>
                <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", letterSpacing: "0.03em", padding: "2px 8px", borderRadius: 4, background: "rgba(220,38,38,0.07)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626" }}>{s.threats[0]}</span>
                <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)", marginLeft: "auto", fontFamily: "var(--font-mono), monospace" }}>{fmt(s.createdAt)}</span>
              </div>
              <div style={{
                fontSize: "var(--text-body)", color: "var(--text-heading)", lineHeight: 1.6, marginBottom: 14,
                padding: "12px 14px", background: "rgba(220,38,38,0.05)", border: "1px solid rgba(220,38,38,0.1)",
                borderRadius: 8, fontFamily: "var(--font-mono), monospace",
              }}>
                &ldquo;<HighlightedInput input={s.input} segment={s.flaggedSegment} />&rdquo;
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                <span style={{ fontSize: "var(--text-badge)", padding: "2px 8px", borderRadius: 4, background: "var(--bg-hover-glass)", border: "1px solid var(--border-input-glass)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace" }}>{s.detectionLayer}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ height: 3, background: "var(--usage-bar-track)", borderRadius: 2, width: 80, overflow: "hidden" }}>
                    <div style={{ width: `${s.confidence * 100}%`, height: "100%", background: "#DC2626", borderRadius: 2 }} />
                  </div>
                  <span style={{ fontSize: "var(--text-label)", color: "#DC2626", fontFamily: "var(--font-mono), monospace" }}>{s.confidence.toFixed(2)}</span>
                </div>
                <span style={{ fontSize: "var(--text-meta)", color: "#16A34A", fontFamily: "var(--font-mono), monospace", fontWeight: 600 }}>{s.latencyMs}ms</span>
                <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
                  <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", fontFamily: "var(--font-mono), monospace" }}>{s.id.slice(0, 12)}</span>
                  <span style={{ color: "var(--text-ghost)" }}>&middot;</span>
                  <button onClick={(e) => { e.stopPropagation(); onShare(s); }} style={{ fontSize: "var(--text-label)", color: "#F6821F", cursor: "pointer", background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.25)", borderRadius: 6, padding: "4px 10px" }}>Share &rarr;</button>
                </div>
              </div>
            </div>
          );
        }
        return (
          <div key={s.id} onClick={() => onCardClick(s)} style={{
            background: "var(--bg-card-glass-dim)", border: "1px solid var(--border-subtle-glass)",
            borderRadius: 12, padding: "14px 20px", marginBottom: 10, cursor: "pointer",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }}>Safe</span>
              <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.input}</span>
              <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", fontFamily: "var(--font-mono), monospace" }}>{s.latencyMs}ms</span>
              <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)", fontFamily: "var(--font-mono), monospace" }}>{fmt(s.createdAt)}</span>
            </div>
          </div>
        );
      })}
      {scans.length === 0 && (
        <div style={{ padding: "48px 0", textAlign: "center", color: "var(--text-label-faint)", fontSize: "var(--text-body-sm)" }}>No scans match your filters.</div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          padding: "16px 0", display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>
            Showing <span style={{ color: "var(--text-secondary)" }}>{start}&ndash;{end}</span> of <span style={{ color: "var(--text-secondary)" }}>{total}</span>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <button disabled={page === 1} onClick={() => onPageChange(page - 1)} style={{
              height: 30, padding: "0 12px", borderRadius: 6, fontSize: "var(--text-meta)", cursor: page === 1 ? "not-allowed" : "pointer",
              background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: page === 1 ? "var(--text-ghost)" : "var(--text-secondary)",
            }}>&larr; Prev</button>
            <button disabled={page === totalPages} onClick={() => onPageChange(page + 1)} style={{
              height: 30, padding: "0 12px", borderRadius: 6, fontSize: "var(--text-meta)", cursor: page === totalPages ? "not-allowed" : "pointer",
              background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: page === totalPages ? "var(--text-ghost)" : "var(--text-secondary)",
            }}>Next &rarr;</button>
          </div>
        </div>
      )}
    </div>
  );
}
