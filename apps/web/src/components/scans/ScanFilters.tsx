"use client";

import { useRef, useCallback } from "react";
import type { Verdict, DateRange, ViewMode } from "./types";

type Props = {
  verdict: Verdict;
  range: DateRange;
  search: string;
  view: ViewMode;
  totalCount: number;
  flaggedCount: number;
  safeCount: number;
  onVerdictChange: (v: Verdict) => void;
  onRangeChange: (r: DateRange) => void;
  onSearchChange: (s: string) => void;
  onViewChange: (v: ViewMode) => void;
  onExport: () => void;
};

function Pill({ label, active, color, count, onClick }: {
  label: string; active: boolean; color: "orange" | "red" | "green"; count?: number; onClick: () => void;
}) {
  const styles: Record<string, { bg: string; border: string; color: string }> = {
    orange: { bg: "rgba(246,130,31,0.12)", border: "rgba(246,130,31,0.3)", color: "#F6821F" },
    red: { bg: "rgba(220,38,38,0.1)", border: "rgba(220,38,38,0.25)", color: "#DC2626" },
    green: { bg: "rgba(22,163,74,0.1)", border: "rgba(22,163,74,0.25)", color: "#16A34A" },
  };
  const s = styles[color];
  return (
    <button onClick={onClick} style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      height: 32, padding: "0 14px", borderRadius: 20, fontSize: "var(--text-body-sm)", cursor: "pointer",
      background: active ? s.bg : "var(--btn-secondary-bg)",
      border: active ? `1px solid ${s.border}` : "1px solid var(--border-strong-glass)",
      color: active ? s.color : "var(--text-secondary)",
      transition: "all 150ms",
    }}>
      {label}
      {active && count !== undefined && (
        <span style={{ fontSize: "var(--text-label)", fontWeight: 600 }}>{count}</span>
      )}
    </button>
  );
}

const RANGE_LABELS: Record<DateRange, string> = { today: "Today", "7days": "7 days", "30days": "30 days" };
const RANGE_DISPLAY: Record<DateRange, string> = { today: "Today", "7days": "Last 7 days", "30days": "Last 30 days" };

export function ScanFilters(props: Props) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleSearch = useCallback((val: string) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => props.onSearchChange(val), 300);
  }, [props]);

  const verdictColor = props.verdict === "flagged" ? "#DC2626" : props.verdict === "safe" ? "#16A34A" : "var(--text-secondary)";

  return (
    <div style={{
      background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)",
      borderRadius: 12, padding: "16px 20px", marginBottom: 16, boxShadow: "var(--shadow-subtle)",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        {/* Left pills */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <Pill label="All" active={props.verdict === "all"} color="orange" onClick={() => props.onVerdictChange("all")} />
            <Pill label="Flagged" active={props.verdict === "flagged"} color="red" count={props.verdict === "flagged" ? props.flaggedCount : undefined} onClick={() => props.onVerdictChange("flagged")} />
            <Pill label="Safe" active={props.verdict === "safe"} color="green" count={props.verdict === "safe" ? props.safeCount : undefined} onClick={() => props.onVerdictChange("safe")} />
          </div>
          <div style={{ width: 1, height: 20, background: "var(--divider-separator)" }} />
          <div style={{ display: "flex", gap: 6 }}>
            {(["today", "7days", "30days"] as const).map((r) => (
              <Pill key={r} label={RANGE_LABELS[r]} active={props.range === r} color="orange" onClick={() => props.onRangeChange(r)} />
            ))}
          </div>
        </div>

        {/* Right controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Search */}
          <div style={{ position: "relative" }}>
            <svg style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={props.search ? "#F6821F" : "#444"} strokeWidth="3" strokeLinecap="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              defaultValue={props.search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search inputs..."
              style={{
                background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)",
                borderRadius: 8, padding: "0 12px 0 36px", height: 36, color: "var(--text-heading)",
                fontSize: "var(--text-body-sm)", width: 220, outline: "none",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(246,130,31,0.3)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-strong-glass)"; }}
            />
          </div>

          {/* View toggles */}
          {(["table", "feed"] as const).map((v) => (
            <button key={v} onClick={() => props.onViewChange(v)} style={{
              width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
              background: props.view === v ? "rgba(246,130,31,0.12)" : "var(--btn-secondary-bg)",
              border: props.view === v ? "1px solid rgba(246,130,31,0.3)" : "1px solid var(--border-strong-glass)",
            }}>
              {v === "table" ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={props.view === v ? "#F6821F" : "#666"} strokeWidth="3" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={props.view === v ? "#F6821F" : "#666"} strokeWidth="3" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
              )}
            </button>
          ))}

          <div style={{ width: 1, height: 20, background: "var(--divider-separator)" }} />

          {/* Export CSV */}
          <button onClick={props.onExport} style={{
            display: "flex", alignItems: "center", gap: 6, height: 34, padding: "0 14px",
            background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)",
            borderRadius: 8, color: "var(--text-secondary)", fontSize: "var(--text-body-sm)", cursor: "pointer",
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary line */}
      <div style={{ marginTop: 12, fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>
        Showing <span style={{ color: verdictColor }}>{props.totalCount} {props.verdict === "all" ? "" : props.verdict} scans</span> &middot; {RANGE_DISPLAY[props.range]}
        {props.search && <> matching <span style={{ color: "#F6821F", fontFamily: "var(--font-mono), monospace" }}>&ldquo;{props.search}&rdquo;</span></>}
      </div>
    </div>
  );
}
