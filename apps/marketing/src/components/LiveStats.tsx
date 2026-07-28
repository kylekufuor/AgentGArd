"use client";

import { useEffect, useRef, useState } from "react";

interface Stats {
  total_scans: number;
  threats_blocked: number;
  avg_latency_ms: number;
  agents_protected: number;
}

/**
 * Reports what the API actually reports. There is no seeded fallback and
 * no simulated tick between polls: if /v1/stats does not answer, the band
 * does not render. Inventing traffic numbers on a security site is not a
 * design decision we are willing to make.
 */
function useStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const hasData = useRef(false);

  useEffect(() => {
    alive.current = true;
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

    const load = async () => {
      try {
        const res = await fetch(`${base}/v1/stats`);
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { data: Stats };
        if (!alive.current) return;
        hasData.current = true;
        setStats(body.data);
        setFailed(false);
      } catch {
        // A later poll failing must not blank out numbers already on screen.
        if (!alive.current || hasData.current) return;
        setFailed(true);
      }
    };

    void load();
    const id = setInterval(() => void load(), 30_000);
    return () => {
      alive.current = false;
      clearInterval(id);
    };
  }, []);

  return { stats, failed };
}

function Figure({
  label,
  value,
  suffix,
  loading,
  first,
}: {
  label: string;
  value: string;
  suffix?: string;
  loading: boolean;
  first?: boolean;
}) {
  return (
    <div
      className="py-8 sm:px-10"
      style={{
        borderLeft: first ? "none" : "1px solid var(--line)",
        paddingLeft: first ? 0 : undefined,
      }}
    >
      <div className="eyebrow mb-3">{label}</div>
      {loading ? (
        <div className="skeleton h-[34px] w-[7.5ch]" />
      ) : (
        <div className="mono tnum text-[30px] font-medium leading-none tracking-[-0.03em] text-fg">
          {value}
          {suffix ? (
            <span className="ml-0.5 text-[18px] text-fg-3">{suffix}</span>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function LiveStats() {
  const { stats, failed } = useStats();
  const loading = stats === null;

  if (failed) return null;

  return (
    <section
      className="border-t"
      style={{ background: "var(--ink-850)", borderTopColor: "var(--line)" }}
    >
      <div className="mx-auto max-w-[1180px] px-6 py-14 lg:px-10">
        <div className="mb-2 flex items-center gap-2.5">
          <span
            className="pulse-dot h-1.5 w-1.5 rounded-[var(--r-pill)]"
            style={{ background: "var(--safe-fg)" }}
          />
          <span className="eyebrow">Live from the API</span>
        </div>
        <p className="max-w-[46ch] text-[14px] leading-[1.6] text-fg-3">
          Totals across every account since launch, refreshed every thirty
          seconds. These are the numbers our own dashboard reads.
        </p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3">
          <Figure
            first
            label="Inputs scanned"
            value={(stats?.total_scans ?? 0).toLocaleString("en-US")}
            loading={loading}
          />
          <Figure
            label="Threats blocked"
            value={(stats?.threats_blocked ?? 0).toLocaleString("en-US")}
            loading={loading}
          />
          <Figure
            label="Mean latency"
            value={String(stats?.avg_latency_ms ?? 0)}
            suffix="ms"
            loading={loading}
          />
        </div>
      </div>
    </section>
  );
}
