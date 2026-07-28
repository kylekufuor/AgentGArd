"use client";

import { useMemo, useState } from "react";

/** Mirrors the published plan table exactly. Free is a hard cutoff. */
const PLANS = [
  { name: "Free", base: 0, included: 1_000, overage: null },
  { name: "Starter", base: 10, included: 10_000, overage: 0.002 },
  { name: "Pro", base: 29, included: 50_000, overage: 0.001 },
  { name: "Scale", base: 89, included: 200_000, overage: 0.0005 },
] as const;

const MAX = 400_000;

function cheapest(scans: number) {
  const priced = PLANS.flatMap((p) => {
    const over = Math.max(0, scans - p.included);
    if (over > 0 && p.overage === null) return [];
    const overageCost = over * (p.overage ?? 0);
    return [{ ...p, over, overageCost, total: p.base + overageCost }];
  });
  return priced.sort((a, b) => a.total - b.total)[0];
}

function money(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className="flex items-baseline justify-between py-3"
      style={{ borderTop: "1px solid var(--line)" }}
    >
      <span className={`text-[14px] ${strong ? "text-fg" : "text-fg-3"}`}>{label}</span>
      <span
        className={`mono tnum text-[14px] ${strong ? "font-medium text-fg" : "text-fg-2"}`}
      >
        {value}
      </span>
    </div>
  );
}

export function ScanEstimator() {
  const [scans, setScans] = useState(25_000);
  const pick = useMemo(() => cheapest(scans), [scans]);
  const beyond = scans >= MAX;

  return (
    <div
      className="rounded-[var(--r-md)] p-7"
      style={{ background: "var(--ink-800)", border: "1px solid var(--line)" }}
    >
      <label htmlFor="scan-volume" className="eyebrow mb-3 block">
        Scans per month
      </label>
      <div className="mono tnum mb-5 block text-[32px] font-medium leading-none tracking-[-0.03em] text-fg">
        {scans.toLocaleString("en-US")}
      </div>
      <input
        id="scan-volume"
        type="range"
        className="track"
        min={1_000}
        max={MAX}
        step={1_000}
        value={scans}
        onChange={(e) => setScans(Number(e.target.value))}
        aria-valuetext={`${scans.toLocaleString("en-US")} scans per month`}
      />

      <div className="mt-6">
        {beyond ? (
          <>
            <Row label="Recommended" value="Enterprise" strong />
            <Row label="Monthly cost" value="Quoted" />
            <p className="pt-4 text-[13px] leading-[1.6] text-fg-3">
              Past 400,000 scans we price against your traffic shape rather than
              a table. Write to hello@agentgard.dev.
            </p>
          </>
        ) : (
          <>
            <Row label="Cheapest plan" value={pick.name} strong />
            <Row label="Included scans" value={pick.included.toLocaleString("en-US")} />
            <Row
              label="Overage scans"
              value={pick.over > 0 ? pick.over.toLocaleString("en-US") : "None"}
            />
            <Row label="Overage cost" value={money(pick.overageCost)} />
            <div
              className="mt-1 flex items-baseline justify-between pt-4"
              style={{ borderTop: "1px solid var(--line-2)" }}
            >
              <span className="text-[15px] font-medium text-fg">Monthly total</span>
              <span className="mono tnum text-[24px] font-medium tracking-[-0.02em] text-accent">
                {money(pick.total)}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
