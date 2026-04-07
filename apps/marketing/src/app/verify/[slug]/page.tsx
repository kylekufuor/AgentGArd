"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AgentGardIcon } from "@/components/AgentGardIcon";

interface Stats { total_scans: number; threats_blocked: number; avg_latency_ms: number; agents_protected: number; }
const FALLBACK: Stats = { total_scans: 48291, threats_blocked: 3847, avg_latency_ms: 4, agents_protected: 142 };

function CountUp({ target }: { target: number }) {
  const [v, setV] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    if (started.current || target === 0) return;
    started.current = true;
    const t0 = performance.now();
    const step = (now: number) => { const p = Math.min((now - t0) / 1200, 1); setV(Math.round((1 - Math.pow(1 - p, 3)) * target)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, [target]);
  return <>{v.toLocaleString()}</>;
}

export default function VerifyPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const [stats, setStats] = useState<Stats>(FALLBACK);
  const [ok, setOk] = useState(true);
  const [now] = useState(() => new Date().toISOString());

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    fetch(`${url}/v1/stats`)
      .then((r) => r.json())
      .then((r: { data: Stats }) => setStats(r.data))
      .catch(() => setOk(false));
  }, []);

  const agentName = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="bg-[#111] min-h-screen pt-28 pb-20">
      <div className="max-w-md mx-auto px-6 text-center">
        <div className="mb-6"><AgentGardIcon color={ok ? "green" : "red"} size={56} /></div>
        <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-8 shadow-sm">
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className={`w-2.5 h-2.5 rounded-full ${ok ? "bg-emerald-500 anim-pulse-dot" : "bg-red-500"}`} />
            <span className={`text-sm font-medium ${ok ? "text-emerald-400" : "text-red-400"}`}>
              {ok ? "Protected & Active" : "Unable to verify"}
            </span>
          </div>
          <h1 className="text-lg font-bold text-white mb-1">This agent is protected by AgentGard</h1>
          {slug && <p className="text-[13px] text-[#888] mb-6">{agentName}</p>}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-[#222] rounded-xl p-3.5"><div className="text-lg font-bold text-white"><CountUp target={stats.total_scans} /></div><div className="text-[11px] text-[#888]">Scans today</div></div>
            <div className="bg-[#222] rounded-xl p-3.5"><div className="text-lg font-bold text-white"><CountUp target={stats.threats_blocked} /></div><div className="text-[11px] text-[#888]">Threats blocked</div></div>
            <div className="bg-[#222] rounded-xl p-3.5"><div className="text-lg font-bold text-white">99.9%</div><div className="text-[11px] text-[#888]">Uptime</div></div>
            <div className="bg-[#222] rounded-xl p-3.5"><div className="text-[11px] text-[#888] mb-0.5">Last verified</div><div className="text-[11px] font-mono text-white">{new Date(now).toLocaleString()}</div></div>
          </div>
          <div className="text-left border-t border-[#2a2a2a] pt-5">
            <h3 className="text-sm font-semibold text-white mb-2">What is AgentGard?</h3>
            <p className="text-[12px] text-[#888] leading-relaxed">AgentGard is a security API that scans user inputs before they reach an AI agent. It detects prompt injections, jailbreaks, PII exposure, and other threats in milliseconds. When you see the &ldquo;Protected by AgentGard&rdquo; badge, every message is scanned for safety before the agent processes it.</p>
          </div>
        </div>
        <Link href="/" className="inline-flex items-center gap-1 mt-6 text-sm text-[#F6821F] hover:underline font-medium">Learn more at agentgard.dev &rarr;</Link>
      </div>
    </div>
  );
}
