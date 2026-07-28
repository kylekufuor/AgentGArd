"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { GardMark, Icon } from "@/components/Icon";

interface Stats {
  total_scans: number;
  threats_blocked: number;
  avg_latency_ms: number;
  agents_protected: number;
}

type Status = "loading" | "ok" | "unreachable";

function Cell({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status: Status;
}) {
  return (
    <div
      className="p-4"
      style={{ background: "var(--ink-850)", borderRadius: "var(--r-sm)" }}
    >
      <div className="eyebrow mb-2">{label}</div>
      {status === "loading" ? (
        <div className="skeleton h-[18px] w-[6ch]" />
      ) : (
        <div className="mono tnum text-[15px] font-medium text-fg">{value}</div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [stats, setStats] = useState<Stats | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    fetch(`${base}/v1/stats`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((r: { data: Stats }) => {
        setStats(r.data);
        setStatus("ok");
        setCheckedAt(new Date().toLocaleTimeString());
      })
      .catch(() => setStatus("unreachable"));
  }, []);

  const agentName = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const ok = status === "ok";
  const tone = ok
    ? "var(--safe-fg)"
    : status === "loading"
      ? "var(--fg-3)"
      : "var(--warn)";

  return (
    <div className="min-h-screen pb-24 pt-32">
      <div className="mx-auto max-w-[460px] px-6">
        <div className="mb-7 flex justify-center">
          <GardMark size={44} color={ok ? "var(--safe)" : "var(--accent)"} />
        </div>

        <div
          className="p-7"
          style={{
            background: "var(--ink-800)",
            border: "1px solid var(--line)",
            borderRadius: "var(--r-md)",
          }}
        >
          <div className="mb-5 flex items-center justify-center gap-2.5">
            <span
              className={status === "loading" ? "" : "pulse-dot"}
              style={{
                width: 7,
                height: 7,
                borderRadius: "var(--r-pill)",
                background: tone,
              }}
            />
            <span className="text-[14px] font-medium" style={{ color: tone }}>
              {status === "loading"
                ? "Checking"
                : ok
                  ? "Protected and active"
                  : "Cannot reach the API right now"}
            </span>
          </div>

          <h1 className="text-center text-[18px] font-semibold tracking-[-0.02em] text-fg">
            This agent is protected by AgentGard
          </h1>
          {slug && (
            <p className="mono mt-2 text-center text-[13px] text-fg-3">{agentName}</p>
          )}

          <div className="mt-7 grid grid-cols-2 gap-2.5">
            <Cell
              label="Inputs scanned"
              value={(stats?.total_scans ?? 0).toLocaleString("en-US")}
              status={status}
            />
            <Cell
              label="Threats blocked"
              value={(stats?.threats_blocked ?? 0).toLocaleString("en-US")}
              status={status}
            />
            <Cell
              label="Mean latency"
              value={`${stats?.avg_latency_ms ?? 0}ms`}
              status={status}
            />
            <Cell label="Checked" value={checkedAt ?? ""} status={status} />
          </div>

          <div
            className="mt-7 border-t pt-5 text-left"
            style={{ borderTopColor: "var(--line)" }}
          >
            <h2 className="mb-2 text-[14px] font-semibold text-fg">
              What is AgentGard?
            </h2>
            <p className="text-[13px] leading-[1.7] text-fg-3">
              A scanning API that checks user input, tool definitions, and tool
              output before an agent acts on any of them. Eleven threat types,
              with the pattern layer answering in under five milliseconds. When
              you see this badge, everything reaching the agent has been through
              it.
            </p>
          </div>
        </div>

        <div className="mt-7 text-center">
          <Link href="/" className="link inline-flex items-center gap-2 text-[14px]">
            More at agentgard.dev
            <Icon name="arrowRight" size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
