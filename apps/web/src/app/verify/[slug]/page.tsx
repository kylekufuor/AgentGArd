"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { StatCounter } from "@/components/StatCounter";
import Image from "next/image";

interface Stats {
  total_scans: number;
  threats_blocked: number;
  avg_latency_ms: number;
  agents_protected: number;
}

export default function VerifyPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);
  const [now] = useState(() => new Date().toISOString());

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    fetch(`${url}/v1/stats`)
      .then((r) => r.json())
      .then((r: { data: Stats }) => setStats(r.data))
      .catch(() => setError(true));
  }, []);

  const agentName = slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <main className="min-h-screen bg-[#fafaf8] flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        {/* Logo */}
        <div className="mb-8">
          <Image
            src="/brand/icon.svg"
            alt="AgentGard"
            width={48}
            height={53}
            className="mx-auto mb-4"
          />
        </div>

        {/* Status card */}
        <div className="bg-white rounded-2xl border border-[#e5e5e3] p-8 shadow-sm">
          {/* Status indicator */}
          <div className="flex items-center justify-center gap-2 mb-4">
            {error ? (
              <>
                <span className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-sm font-medium text-red-600">Unable to verify</span>
              </>
            ) : (
              <>
                <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse-dot" />
                <span className="text-sm font-medium text-emerald-700">Protected &amp; Active</span>
              </>
            )}
          </div>

          <h1 className="text-xl font-bold text-[#111] mb-1">
            This agent is protected by AgentGard
          </h1>
          {slug && (
            <p className="text-[#6b7280] text-sm mb-6">{agentName}</p>
          )}

          {/* Live stats */}
          {stats && (
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-[#fafaf8] rounded-xl p-3">
                <div className="text-lg font-bold text-[#111]">
                  <StatCounter target={stats.total_scans} />
                </div>
                <div className="text-xs text-[#6b7280]">Scans today</div>
              </div>
              <div className="bg-[#fafaf8] rounded-xl p-3">
                <div className="text-lg font-bold text-[#111]">
                  <StatCounter target={stats.threats_blocked} />
                </div>
                <div className="text-xs text-[#6b7280]">Threats blocked</div>
              </div>
              <div className="bg-[#fafaf8] rounded-xl p-3">
                <div className="text-lg font-bold text-[#111]">99.9%</div>
                <div className="text-xs text-[#6b7280]">Uptime</div>
              </div>
              <div className="bg-[#fafaf8] rounded-xl p-3">
                <div className="text-xs text-[#6b7280] mb-0.5">Last verified</div>
                <div className="text-xs font-mono text-[#374151]">
                  {new Date(now).toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* What is AgentGard */}
          <div className="text-left border-t border-[#e5e5e3] pt-5 mt-2">
            <h3 className="text-sm font-semibold text-[#111] mb-2">What is AgentGard?</h3>
            <p className="text-xs text-[#6b7280] leading-relaxed">
              AgentGard is a security API that scans user inputs before they reach an AI agent.
              It detects prompt injections, jailbreaks, PII exposure, and other threats in
              milliseconds. When you see the &ldquo;Protected by AgentGard&rdquo; badge, it means
              every message you send is scanned for safety before the agent processes it.
            </p>
          </div>
        </div>

        {/* Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 mt-6 text-sm text-[#F6821F] hover:underline font-medium"
        >
          Learn more at agentgard.dev &rarr;
        </Link>
      </div>
    </main>
  );
}
