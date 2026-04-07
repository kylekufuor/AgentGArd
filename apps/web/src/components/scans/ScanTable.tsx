"use client";

import type { ScanRow } from "./types";

type Props = {
  scans: ScanRow[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (p: number) => void;
  onRowClick: (scan: ScanRow) => void;
  onShare: (scan: ScanRow) => void;
};

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function ScanTable({ scans, page, totalPages, total, onPageChange, onRowClick, onShare }: Props) {
  const start = (page - 1) * 25 + 1;
  const end = Math.min(page * 25, total);

  const pages: (number | "...")[] = [];
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <div style={{
      background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)",
      borderRadius: 12, overflow: "hidden", boxShadow: "var(--shadow-card)",
    }}>
      {/* Header */}
      <div style={{
        display: "grid", gridTemplateColumns: "150px 1fr 100px 160px 60px 80px",
        gap: 12, padding: "12px 16px", borderBottom: "1px solid var(--border-strong-glass)", alignItems: "center",
      }}>
        {["Time", "Input", "Verdict", "Threat", "ms", "Share"].map((h) => (
          <div key={h} style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 500 }}>{h}</div>
        ))}
      </div>

      {/* Rows */}
      <div style={{ padding: "0 4px" }}>
        {scans.map((s, i) => {
          const flagged = !s.safe;
          const fastFlagged = flagged && s.latencyMs < 10;
          return (
            <div
              key={s.id}
              onClick={() => onRowClick(s)}
              style={{
                display: "grid", gridTemplateColumns: "150px 1fr 100px 160px 60px 80px",
                gap: 12, alignItems: "center",
                padding: flagged ? "12px 16px 12px 14px" : "12px 16px",
                borderBottom: i < scans.length - 1 ? "1px solid var(--border-divider)" : "none",
                borderLeft: flagged ? "2px solid #DC2626" : "none",
                cursor: "pointer", transition: "background 150ms",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-subtle-glass)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", fontFamily: "var(--font-mono), monospace" }}>{fmt(s.createdAt)}</div>
              <div style={{ fontSize: "var(--text-body-sm)", color: flagged ? "var(--text-heading)" : "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.input}</div>
              <div>
                <span style={{
                  fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.05em",
                  ...(s.safe
                    ? { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }
                    : { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }),
                }}>{s.safe ? "Safe" : "Flagged"}</span>
              </div>
              <div>
                {s.safe ? (
                  <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-faint)" }}>&mdash;</span>
                ) : (
                  <span style={{
                    fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", letterSpacing: "0.03em",
                    padding: "2px 8px", borderRadius: 4,
                    background: "rgba(220,38,38,0.07)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626",
                  }}>{s.threats[0] ?? "UNKNOWN"}</span>
                )}
              </div>
              <div style={{ fontSize: "var(--text-body-sm)", fontFamily: "var(--font-mono), monospace", textAlign: "right", color: fastFlagged ? "#16A34A" : "var(--text-label-dim)", fontWeight: fastFlagged ? 600 : 400 }}>{s.latencyMs}</div>
              <div style={{ display: "flex", justifyContent: "center" }}>
                <button
                  onClick={(e) => { e.stopPropagation(); onShare(s); }}
                  style={{
                    width: 26, height: 26, borderRadius: 6,
                    background: "var(--btn-secondary-bg)", border: "1px solid var(--border-card-glass)",
                    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                  }}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3" strokeLinecap="round">
                    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                </button>
              </div>
            </div>
          );
        })}
        {scans.length === 0 && (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--text-label-faint)", fontSize: "var(--text-body-sm)" }}>No scans match your filters.</div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          padding: "12px 20px", borderTop: "1px solid var(--border-card-glass)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>
            Showing <span style={{ color: "var(--text-secondary)" }}>{start}&ndash;{end}</span> of <span style={{ color: "var(--text-secondary)" }}>{total}</span> scans
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <button disabled={page === 1} onClick={() => onPageChange(page - 1)} style={{
              height: 30, padding: "0 12px", borderRadius: 6, fontSize: "var(--text-meta)", cursor: page === 1 ? "not-allowed" : "pointer",
              background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: page === 1 ? "var(--text-ghost)" : "var(--text-secondary)",
            }}>&larr; Prev</button>
            {pages.map((p, i) =>
              p === "..." ? (
                <span key={`e${i}`} style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", padding: "0 4px" }}>&hellip;</span>
              ) : (
                <button key={p} onClick={() => onPageChange(p)} style={{
                  width: 30, height: 30, borderRadius: 6, display: "inline-flex", alignItems: "center", justifyContent: "center",
                  fontSize: "var(--text-meta)", cursor: "pointer", border: "none",
                  background: p === page ? "rgba(246,130,31,0.12)" : "transparent",
                  color: p === page ? "#F6821F" : "var(--text-label-dim)",
                }}>{p}</button>
              )
            )}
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
