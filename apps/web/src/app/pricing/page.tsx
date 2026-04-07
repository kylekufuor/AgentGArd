"use client";

import Link from "next/link";

const PLANS = [
  {
    name: "FREE",
    price: "$0",
    scans: "1,000",
    overage: "Hard cutoff",
    features: ["1,000 scans/mo", "Heuristic + LLM detection", "2 API keys", "Community support"],
    cta: "Get started free",
  },
  {
    name: "STARTER",
    price: "$10",
    scans: "10,000",
    overage: "$0.002/scan",
    features: ["10,000 scans/mo", "Everything in Free", "5 API keys", "Webhooks", "Pay as you go"],
    cta: "Start building",
  },
  {
    name: "PRO",
    price: "$29",
    scans: "50,000",
    overage: "$0.001/scan",
    features: ["50,000 scans/mo", "Unlimited API keys", "200 req/sec rate limit", "Priority support", "Webhooks"],
    cta: "Go Pro",
  },
  {
    name: "SCALE",
    price: "$89",
    scans: "200,000",
    overage: "$0.0005/scan",
    features: ["200,000 scans/mo", "Everything in Pro", "500 req/sec rate limit", "Dedicated support", "Custom threat rules"],
    cta: "Contact us",
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#fafaf8]">
      <div className="max-w-5xl mx-auto px-6 pt-24 pb-32">
        <div className="text-center mb-16">
          <Link href="/" className="text-sm text-[#6b7280] hover:text-[#111] transition-colors">
            &larr; Back
          </Link>
          <h1 className="text-4xl sm:text-5xl font-bold text-[#111] mt-4">
            Simple, transparent pricing
          </h1>
          <p className="mt-4 text-[#6b7280] text-lg">
            Start free. Scale as your agents grow.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className="relative flex flex-col bg-white rounded-xl border border-[#e5e5e3] p-6"
            >
              <div className="mb-6">
                <h3 className="text-sm font-medium text-[#6b7280]">{plan.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-[#111]">{plan.price}</span>
                  {plan.price !== "$0" && (
                    <span className="text-sm text-[#6b7280]">/mo</span>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#6b7280]">
                  {plan.scans} scans included &middot; overage: {plan.overage}
                </p>
              </div>
              <ul className="flex-1 space-y-3 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-[#374151]">
                    <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={`/signup?plan=${plan.name}`}
                className="block text-center py-2.5 rounded-full text-sm font-medium transition-colors bg-[#111] text-white hover:bg-[#333]"
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
