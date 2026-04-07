"use client";

import { useState } from "react";

const TIERS = [
  { max: 1000, plan: "Free", price: 0 },
  { max: 10000, plan: "Starter", price: 10 },
  { max: 50000, plan: "Pro", price: 29 },
  { max: 200000, plan: "Scale", price: 89 },
];

export function ScanEstimator() {
  const [scans, setScans] = useState(1000);

  const tier = TIERS.find((t) => scans <= t.max) ?? { plan: "Enterprise", price: -1, max: Infinity };

  return (
    <div className="bg-[#1a1a1a] rounded-2xl border border-white/[0.06] p-8 max-w-md mx-auto">
      <h3 className="text-[16px] font-bold text-white mb-6">AgentGard scan estimator</h3>

      <label className="block text-[13px] text-white/50 mb-2">
        Scans per month ({scans.toLocaleString()})
      </label>
      <input
        type="range"
        min={0}
        max={300000}
        step={1000}
        value={scans}
        onChange={(e) => setScans(Number(e.target.value))}
        className="w-full accent-[#F6821F] mb-8"
      />

      <div className="bg-[#111] rounded-xl border border-white/[0.06] p-6 text-center">
        <div className="text-[2rem] font-bold text-[#F6821F]">
          {tier.price >= 0 ? `$${tier.price}` : "Custom"}
        </div>
        <div className="text-[13px] text-white/40 mt-1">Total cost per month</div>
      </div>
    </div>
  );
}
