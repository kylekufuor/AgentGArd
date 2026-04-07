"use client";

import { useState } from "react";
import Link from "next/link";
import { ScanEstimator } from "@/components/ScanEstimator";
import { AnimatedGrid } from "@/components/AnimatedGrid";


const PLANS = [
  {
    name: "Free",
    desc: "Generous enough to actually test in production.",
    price: "$0",
    unit: "per month",
    features: ["1,000 scans per month", "1 API key", "All 7 threat types", "Test environment", "Community support"],
    cta: "Get started",
    ctaHref: "/sign-up",
    highlighted: true,
  },
  {
    name: "Starter",
    desc: "Less than a Cursor subscription. For any dev with a live agent.",
    price: "$10",
    unit: "per month",
    features: ["10,000 scans per month", "3 API keys", "All 7 threat types", "$0.002 per scan over limit", "Email support"],
    cta: "Get started",
    ctaHref: "/sign-up?plan=starter",
    highlighted: false,
  },
  {
    name: "Pro",
    desc: "For teams running agents in production.",
    price: "$29",
    unit: "per month",
    features: ["50,000 scans per month", "10 API keys", "Batch scanning", "Webhook alerts", "$0.001 per scan over limit", "Priority support"],
    cta: "Get started",
    ctaHref: "/sign-up?plan=pro",
    highlighted: false,
  },
  {
    name: "Scale",
    desc: "For high-volume pipelines that can't slow down.",
    price: "$89",
    unit: "per month",
    features: ["200,000 scans per month", "Unlimited API keys", "Custom threat patterns", "$0.0005 per scan over limit", "99.9% SLA", "Dedicated support"],
    cta: "Get started",
    ctaHref: "/sign-up?plan=scale",
    highlighted: false,
  },
  {
    name: "Enterprise",
    desc: "For teams with compliance requirements, custom volumes, or on-prem needs.",
    price: "Custom",
    unit: "",
    features: ["Everything in Scale", "Custom scan volume", "SOC 2 compliance docs", "On-premise deployment", "Dedicated account manager"],
    cta: "Contact sales",
    ctaHref: "mailto:hello@agentgard.dev",
    highlighted: false,
  },
];

const FAQS = [
  { q: "Do you offer custom pricing for high-volume usage?", a: "Yes. If you need more than 200,000 scans per month, email us at hello@agentgard.dev and we'll build a custom plan with volume discounts." },
  { q: "Can I upgrade or downgrade at any time?", a: "Yes. Changes take effect at the start of your next billing cycle. You're never locked in." },
  { q: "Are there any hidden fees?", a: "No. Your base plan price covers your included scans. Overage is billed at a flat per-scan rate, visible on your dashboard in real time." },
  { q: "How does overage billing work?", a: "If you exceed your included scans, each additional scan is billed at your plan's overage rate. You're charged at the end of each billing period." },
  { q: "Do I need a credit card to start?", a: "No. The Free plan requires no payment info at all. You only need a credit card when upgrading to a paid plan." },
  { q: "What happens if I hit my scan limit on the free plan?", a: "Scans will return a 402 QUOTA_EXCEEDED error until the next billing period. Upgrade to a paid plan for overage billing instead of a hard cutoff." },
];

export default function PricingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <>
      {/* ─── HEADER ─── */}
      <section className="bg-[#111] relative overflow-hidden pt-36 pb-20">
        <AnimatedGrid />
        <div className="max-w-[1100px] mx-auto px-8 text-center relative z-10">
          <h1 className="text-[2.5rem] md:text-[3rem] font-bold text-white tracking-tight">Pricing that scales with you.</h1>
          <p className="mt-4 text-[15px] text-white/45 max-w-md mx-auto leading-relaxed">
            Simple, transparent pricing. Start free. No credit card required.
          </p>
        </div>
      </section>

      {/* ─── PLAN CARDS ─── */}
      <section className="bg-[#111] pb-24">
        <div className="max-w-[900px] mx-auto px-8">
          <div className="grid md:grid-cols-2 gap-5 mb-5">
            {PLANS.slice(0, 2).map((plan) => (
              <div key={plan.name} className={`rounded-2xl p-8 ${plan.highlighted ? "bg-[#1a1a1a] border-2 border-[#F6821F]/60" : "bg-[#1a1a1a] border border-white/[0.06]"}`}>
                <h3 className="text-[20px] font-bold text-white mb-1">{plan.name}</h3>
                <p className="text-[13px] text-white/35 mb-6 leading-relaxed">{plan.desc}</p>
                <div className="flex items-baseline gap-1.5 mb-6">
                  <span className="text-[28px] font-bold text-white">{plan.price}</span>
                  {plan.unit && <span className="text-[13px] text-white/35">{plan.unit}</span>}
                </div>
                <div className="text-[13px] text-white/50 mb-4">What&apos;s included:</div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[14px] text-white/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F6821F] mt-2 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.ctaHref} className={`block text-center py-3 rounded-full text-[14px] font-semibold transition-colors ${plan.highlighted ? "bg-[#F6821F] text-white hover:bg-[#E07016]" : "border border-white/20 text-white hover:bg-white/5"}`}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {PLANS.slice(2).map((plan) => (
              <div key={plan.name} className="bg-[#1a1a1a] rounded-2xl border border-white/[0.06] p-7">
                <h3 className="text-[17px] font-bold text-white mb-1">{plan.name}</h3>
                <p className="text-[12px] text-white/35 mb-5 leading-relaxed">{plan.desc}</p>
                <div className="flex items-baseline gap-1.5 mb-5">
                  <span className="text-[24px] font-bold text-white">{plan.price}</span>
                  {plan.unit && <span className="text-[12px] text-white/35">{plan.unit}</span>}
                </div>
                <ul className="space-y-2.5 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[13px] text-white/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F6821F] mt-1.5 shrink-0" />{f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.ctaHref} className="block text-center py-2.5 rounded-full text-[13px] font-semibold border border-white/20 text-white hover:bg-white/5 transition-colors">
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURE HIGHLIGHTS ─── */}
      <section className="bg-[#111] pb-24 border-t border-white/[0.04]">
        <div className="max-w-[900px] mx-auto px-8 pt-20">
          <div className="grid sm:grid-cols-3 gap-12 text-center">
            {[
              { icon: "M12 2v20M2 12h20", title: "Free forever", desc: "1,000 scans every month at no cost. No credit card. No expiry." },
              { icon: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5", title: "Simple overage", desc: "Exceed your limit? Pay a flat rate per additional scan. No surprises." },
              { icon: "M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z", title: "Save 20% annually", desc: "Pay for a year upfront and get 2 months free across all paid plans." },
            ].map((h) => (
              <div key={h.title}>
                <div className="flex justify-center mb-5">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-40"><path d={h.icon} /></svg>
                </div>
                <h3 className="text-[16px] font-bold text-white mb-2">{h.title}</h3>
                <p className="text-[13px] text-white/40 leading-relaxed">{h.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── COST ESTIMATOR ─── */}
      <section className="bg-[#111] py-28">
        <div className="max-w-[600px] mx-auto px-8">
          <div className="text-center mb-12">
            <h2 className="text-[2rem] md:text-[2.3rem] font-bold text-white tracking-tight">AgentGard scan estimator</h2>
            <p className="mt-3 text-[15px] text-white/40">Start free. Scale as you grow. Estimate your monthly cost below.</p>
          </div>
          <ScanEstimator />
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="bg-[#111] py-28 border-t border-white/[0.04]">
        <div className="max-w-[700px] mx-auto px-8">
          <div className="text-center mb-16">
            <span className="inline-block text-[13px] text-white/50 border border-white/15 rounded-full px-4 py-1.5 mb-6">FAQs</span>
            <h2 className="text-[2.2rem] md:text-[2.5rem] font-bold text-white tracking-tight leading-tight">Questions? We got answers</h2>
            <p className="mt-3 text-[15px] text-white/40">Everything you need to know before you integrate.</p>
          </div>
          <div className="border-t border-white/[0.08]">
            {FAQS.map((f, i) => (
              <div key={i} className="border-b border-white/[0.08]">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between py-6 text-left group">
                  <span className="text-[15px] font-medium text-white pr-8">{f.q}</span>
                  <span className={`text-white/40 text-xl transition-transform shrink-0 ${openFaq === i ? "rotate-45" : ""}`}>+</span>
                </button>
                {openFaq === i && <div className="pb-6 text-[14px] text-white/40 leading-[1.7] -mt-1">{f.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── ORANGE CTA — after FAQ ─── */}
      <section className="bg-[#111] pt-4 pb-20">
        <div className="max-w-[1100px] mx-auto px-8">
          <div className="bg-[#F6821F] rounded-3xl py-20 px-8 text-center">
            <h2 className="text-[2rem] md:text-[2.5rem] font-bold text-white tracking-tight leading-tight">Start protecting your agents today</h2>
            <p className="mt-3 text-white/80 text-[15px]">Your first 1,000 scans are free. No credit card needed.</p>
            <Link href="/sign-up" className="inline-flex items-center mt-8 px-9 py-3.5 bg-white text-[#111] text-[15px] font-semibold hover:bg-gray-100 transition-colors uppercase tracking-[0.06em]">
              Get your API key
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
