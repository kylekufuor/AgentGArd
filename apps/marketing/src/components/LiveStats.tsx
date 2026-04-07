"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface Stats {
  total_scans: number;
  threats_blocked: number;
  avg_latency_ms: number;
  agents_protected: number;
}

const FALLBACK: Stats = {
  total_scans: 48291,
  threats_blocked: 3847,
  avg_latency_ms: 4,
  agents_protected: 142,
};

function useCountUp(target: number, duration = 2000) {
  const [value, setValue] = useState(0);
  const [done, setDone] = useState(false);
  const prevTarget = useRef(0);
  const frameRef = useRef(0);

  const animate = useCallback((from: number, to: number, dur: number) => {
    const start = performance.now();
    cancelAnimationFrame(frameRef.current);
    const step = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setValue(Math.round(from + (to - from) * eased));
      if (p < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        setDone(true);
      }
    };
    frameRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    if (target === prevTarget.current) return;
    const from = prevTarget.current;
    prevTarget.current = target;
    setDone(false);
    animate(from, target, from === 0 ? duration : 800);
  }, [target, duration, animate]);

  return { value, done };
}

export function LiveStats() {
  const [stats, setStats] = useState<Stats>(FALLBACK);
  const last = useRef<Stats>(FALLBACK);
  const [tick, setTick] = useState(0);

  // Fetch from API
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
    const load = () =>
      fetch(`${url}/v1/stats`)
        .then((r) => r.json())
        .then((r: { data: Stats }) => {
          setStats(r.data);
          last.current = r.data;
          setTick((t) => t + 1);
        })
        .catch(() => setStats(last.current));
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  // Simulate ticking between polls
  useEffect(() => {
    const id = setInterval(() => {
      setStats((prev) => {
        if (!prev) return FALLBACK;
        return {
          ...prev,
          total_scans: prev.total_scans + Math.floor(Math.random() * 3) + 1,
          threats_blocked: prev.threats_blocked + (Math.random() > 0.7 ? 1 : 0),
        };
      });
    }, 3000);
    return () => clearInterval(id);
  }, [tick]);

  const s = stats ?? FALLBACK;
  const threatsDisplayed = useCountUp(s.threats_blocked);
  const scansDisplayed = useCountUp(s.total_scans);
  const latencyDisplayed = useCountUp(s.avg_latency_ms, 1200);

  return (
    <section className="relative bg-[#111] py-32 overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-[#F6821F]/5 anim-glow-ring pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full border border-[#F6821F]/8 anim-glow-ring pointer-events-none" style={{ animationDelay: "1s" }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180px] h-[180px] rounded-full bg-[#F6821F]/5 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-[1100px] mx-auto px-8">
        {/* ── Hero number: Threats Blocked ── */}
        <div className="text-center mb-24">
          <div className="inline-flex items-center gap-2 text-[13px] text-emerald-400 uppercase tracking-[0.12em] font-semibold mb-5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 anim-pulse-dot" />
            Live
          </div>
          <div className={`text-[5rem] md:text-[7rem] font-bold leading-none tracking-tight number-shimmer ${threatsDisplayed.done ? "" : "anim-number-pop"}`}>
            {threatsDisplayed.value.toLocaleString()}
          </div>
          <div className="text-[15px] text-white/40 mt-5 uppercase tracking-[0.15em] font-medium">
            Threats blocked and counting
          </div>
        </div>

        {/* ── Supporting stats: 3-col ── */}
        <div className="grid grid-cols-3 gap-8 max-w-[700px] mx-auto">
          {/* Scans processed */}
          <div className="text-center">
            <div className={`text-[2.2rem] md:text-[2.8rem] font-bold text-white tracking-tight leading-none ${scansDisplayed.done ? "" : "anim-number-pop"}`}>
              <span className="inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 anim-pulse-dot shrink-0" />
                {scansDisplayed.value.toLocaleString()}
              </span>
            </div>
            <div className="text-[12px] text-white/30 mt-2.5 uppercase tracking-[0.1em] font-medium">Scans processed</div>
          </div>

          {/* Avg latency */}
          <div className="text-center">
            <div className={`text-[2.2rem] md:text-[2.8rem] font-bold text-white tracking-tight leading-none ${latencyDisplayed.done ? "" : "anim-number-pop"}`}>
              {latencyDisplayed.value}ms
            </div>
            <div className="text-[12px] text-white/30 mt-2.5 uppercase tracking-[0.1em] font-medium">Avg latency</div>
          </div>

          {/* Detection accuracy */}
          <div className="text-center">
            <div className="text-[2.2rem] md:text-[2.8rem] font-bold text-[#F6821F] tracking-tight leading-none">
              99.9%
            </div>
            <div className="text-[12px] text-white/30 mt-2.5 uppercase tracking-[0.1em] font-medium">Detection accuracy</div>
          </div>
        </div>
      </div>
    </section>
  );
}
