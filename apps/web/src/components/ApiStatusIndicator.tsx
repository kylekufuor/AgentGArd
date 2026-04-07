"use client";

import { useEffect, useState } from "react";

type Status = "operational" | "degraded" | "incident";

const STATUS_CONFIG: Record<Status, { color: string; label: string; bg: string; border: string; pulse: boolean }> = {
  operational: {
    color: "#16A34A",
    label: "Operational",
    bg: "rgba(22,163,74,0.08)",
    border: "1px solid rgba(22,163,74,0.2)",
    pulse: false,
  },
  degraded: {
    color: "#F59E0B",
    label: "Degraded",
    bg: "rgba(245,158,11,0.08)",
    border: "1px solid rgba(245,158,11,0.2)",
    pulse: false,
  },
  incident: {
    color: "#DC2626",
    label: "Incident",
    bg: "rgba(220,38,38,0.08)",
    border: "1px solid rgba(220,38,38,0.2)",
    pulse: true,
  },
};

function StatusLogo({ color, isIncident }: { color: string; isIncident: boolean }) {
  return (
    <svg width="18" height="22" viewBox="0 0 32 38" xmlns="http://www.w3.org/2000/svg">
      <line x1="16" y1="2" x2="16" y2="0" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <rect x="4" y="2" width="24" height="15" rx="5" fill={color} />
      <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
      <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
      <path d="M16 37 C16 37 2 29 2 21 L2 15 L16 11 L30 15 L30 21 C30 29 16 37 16 37 Z" fill={color} />
      {isIncident ? (
        <>
          <path d="M10 17 L22 29" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M22 17 L10 29" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <path d="M8 22 L13 27 L24 16" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function ApiStatusIndicator() {
  const [status, setStatus] = useState<Status>("operational");

  useEffect(() => {
    const check = () =>
      fetch("/api/health")
        .then((r) => r.json())
        .then((d: { status: Status }) => setStatus(d.status))
        .catch(() => setStatus("incident"));
    check();
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, []);

  const { color, label, bg, border, pulse } = STATUS_CONFIG[status];

  return (
    <a
      href="https://status.agentgard.dev"
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "5px 12px 5px 8px",
        borderRadius: 20,
        background: bg,
        border,
        textDecoration: "none",
        cursor: "pointer",
        animation: pulse ? "ag-status-pulse 1s ease-in-out infinite" : "none",
      }}
    >
      <StatusLogo color={color} isIncident={status === "incident"} />
      <span style={{
        fontSize: "var(--text-meta)",
        color,
        fontFamily: "var(--font-mono), monospace",
        fontWeight: 500,
      }}>
        {label}
      </span>
    </a>
  );
}
