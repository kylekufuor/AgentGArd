"use client";

import { useState } from "react";
import Link from "next/link";
import { ScanEstimator } from "@/components/ScanEstimator";
import { AnimatedGrid } from "@/components/AnimatedGrid";
import { Icon } from "@/components/Icon";

const PLANS = [
  {
    name: "Free",
    desc: "Enough headroom to finish a real integration before you decide anything.",
    price: "$0",
    unit: "per month",
    features: [
      "1,000 scans per month",
      "1 API key",
      "All 11 threat types",
      "Test environment",
      "Community support",
    ],
    cta: "Start free",
    ctaHref: "/sign-up",
    marked: true,
  },
  {
    name: "Starter",
    desc: "One agent in production. Costs less than a single seat of most editors.",
    price: "$10",
    unit: "per month",
    features: [
      "10,000 scans per month",
      "3 API keys",
      "All 11 threat types",
      "$0.002 per scan over limit",
      "Email support",
    ],
    cta: "Choose Starter",
    ctaHref: "/sign-up?plan=starter",
    marked: false,
  },
  {
    name: "Pro",
    desc: "Several agents, webhook alerts, and batch scanning for queue workloads.",
    price: "$29",
    unit: "per month",
    features: [
      "50,000 scans per month",
      "10 API keys",
      "Batch scanning",
      "Webhook alerts",
      "$0.001 per scan over limit",
      "Priority support",
    ],
    cta: "Choose Pro",
    ctaHref: "/sign-up?plan=pro",
    marked: false,
  },
  {
    name: "Scale",
    desc: "High volume pipelines that cannot afford to sit in a queue.",
    price: "$89",
    unit: "per month",
    features: [
      "200,000 scans per month",
      "Unlimited API keys",
      "Custom threat patterns",
      "$0.0005 per scan over limit",
      "99.9% uptime commitment",
      "Dedicated support",
    ],
    cta: "Choose Scale",
    ctaHref: "/sign-up?plan=scale",
    marked: false,
  },
];

const INCLUDED = [
  {
    icon: "surfaceTool" as const,
    t: "All three scan surfaces",
    d: "input, tool_definition, and tool_output on every plan, including Free.",
  },
  {
    icon: "shield" as const,
    t: "All eleven threat types",
    d: "Nothing is held back for a higher tier. The detection engine is the same engine.",
  },
  {
    icon: "gauge" as const,
    t: "The sub-5ms pattern layer",
    d: "The fast path is not a paid feature. It is how the product works.",
  },
  {
    icon: "feed" as const,
    t: "Scan history and CSV export",
    d: "Ninety days on Free, twelve months on paid plans.",
  },
];

const FAQS = [
  {
    q: "What counts as a scan?",
    a: "One POST to /v1/scan is one scan, whatever surface it targets. A batch call counts each input in the batch separately.",
  },
  {
    q: "What happens when I hit the limit on Free?",
    a: "Scans return 402 QUOTA_EXCEEDED until the period rolls over. Free is a hard stop on purpose, so nobody wakes up to a bill they did not agree to. Paid plans bill overage instead.",
  },
  {
    q: "How does overage billing work?",
    a: "Each scan past your included volume is billed at your plan rate and charged at the end of the period. The running total is on your dashboard the whole time.",
  },
  {
    q: "Can I change plans mid month?",
    a: "Yes. The change applies at the start of your next billing cycle, and there is no contract to get out of.",
  },
  {
    q: "Do you need a card for the free plan?",
    a: "No. Free asks for an email address and nothing else. A card is only required when you move to a paid plan.",
  },
  {
    q: "What if I need more than 200,000 scans?",
    a: "Write to hello@agentgard.dev with your monthly volume and we will price it. Above Scale we do volume discounts, on-premise deployment, and SOC 2 documentation.",
  },
];

function PlanCard({ plan }: { plan: (typeof PLANS)[number] }) {
  return (
    <div
      className="flex flex-col rounded-[var(--r-md)] p-6"
      style={{
        background: "var(--ink-800)",
        border: `1px solid ${plan.marked ? "var(--accent-line)" : "var(--line)"}`,
      }}
    >
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-fg">{plan.name}</h2>
        {plan.marked && <span className="eyebrow eyebrow--accent">Start here</span>}
      </div>
      <p className="mb-6 min-h-[3.4em] text-[13px] leading-[1.6] text-fg-3">{plan.desc}</p>
      <div className="mb-6 flex items-baseline gap-1.5">
        <span className="mono tnum text-[28px] font-medium tracking-[-0.03em] text-fg">
          {plan.price}
        </span>
        <span className="text-[13px] text-fg-3">{plan.unit}</span>
      </div>
      <ul className="mb-8 flex-1 space-y-2.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-fg-2">
            <span className="mt-[3px] shrink-0 text-fg-3">
              <Icon name="check" size={13} />
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link
        href={plan.ctaHref}
        className={`btn w-full ${plan.marked ? "btn--primary" : "btn--ghost"}`}
      >
        {plan.cta}
      </Link>
    </div>
  );
}

export default function PricingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* ── Header ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden pb-16 pt-40">
        <AnimatedGrid />
        <div className="relative z-10 mx-auto max-w-[1180px] px-6 lg:px-10">
          <h1 className="max-w-[16ch] text-fg">Priced per scan, not per seat.</h1>
          <p className="mt-6 max-w-[56ch] text-[17px] leading-[1.6] text-fg-2">
            Every plan scans all three surfaces and all eleven threat types. What
            changes as you move up is volume, keys, and how quickly we pick up
            the phone.
          </p>
        </div>
      </section>

      {/* ── Plans ────────────────────────────────────────────── */}
      <section>
        <div className="mx-auto max-w-[1180px] px-6 pb-6 lg:px-10">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => (
              <PlanCard key={plan.name} plan={plan} />
            ))}
          </div>

          <div
            className="mt-4 flex flex-col gap-6 rounded-[var(--r-md)] p-6 sm:flex-row sm:items-center"
            style={{ background: "var(--ink-850)", border: "1px solid var(--line)" }}
          >
            <div className="flex-1">
              <h2 className="mb-1.5 text-[17px] font-semibold tracking-[-0.02em] text-fg">
                Enterprise
              </h2>
              <p className="max-w-[70ch] text-[14px] leading-[1.6] text-fg-2">
                Custom scan volume, SOC 2 documentation, on-premise deployment,
                and a named account manager. If procurement needs a questionnaire
                filled in, we fill it in.
              </p>
            </div>
            <a href="mailto:hello@agentgard.dev" className="btn btn--ghost shrink-0">
              <Icon name="mail" size={15} />
              Talk to us
            </a>
          </div>
        </div>
      </section>

      {/* ── What every plan includes ─────────────────────────── */}
      <section
        className="mt-20 border-t"
        style={{ background: "var(--ink-950)", borderTopColor: "var(--line)" }}
      >
        <div className="mx-auto max-w-[1180px] px-6 py-20 lg:px-10">
          <h2 className="mb-10 max-w-[24ch] text-fg">
            The detection engine does not have tiers.
          </h2>
          <div className="grid gap-x-16 gap-y-2 md:grid-cols-2">
            {INCLUDED.map((row, i) => (
              <div
                key={row.t}
                className="flex gap-4 py-5"
                style={{ borderTop: i < 2 ? "none" : "1px solid var(--line)" }}
              >
                <span className="mt-0.5 shrink-0 text-fg-3">
                  <Icon name={row.icon} size={18} />
                </span>
                <div>
                  <h3 className="text-[15px] font-medium text-fg">{row.t}</h3>
                  <p className="mt-1 max-w-[46ch] text-[14px] leading-[1.6] text-fg-3">
                    {row.d}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Estimator ────────────────────────────────────────── */}
      <section className="border-t" style={{ borderTopColor: "var(--line)" }}>
        <div className="mx-auto max-w-[1180px] px-6 py-24 lg:px-10">
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <div className="eyebrow mb-5">Estimator</div>
              <h2 className="max-w-[18ch] text-fg">Work out what you would pay.</h2>
              <p className="mt-5 max-w-[46ch] text-[16px] leading-[1.7] text-fg-2">
                Drag to your expected monthly volume. The estimator picks the
                cheapest plan that covers it and shows the overage if you spill
                past the included scans.
              </p>
            </div>
            <ScanEstimator />
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section
        className="border-t"
        style={{ background: "var(--ink-950)", borderTopColor: "var(--line)" }}
      >
        <div className="mx-auto max-w-[1180px] px-6 py-24 lg:px-10">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-20">
            <div>
              <h2 className="text-fg">Questions we actually get.</h2>
              <p className="mt-5 text-[15px] leading-[1.7] text-fg-3">
                Something missing? Write to{" "}
                <a href="mailto:hello@agentgard.dev" className="link">
                  hello@agentgard.dev
                </a>
                .
              </p>
            </div>
            <div style={{ borderTop: "1px solid var(--line)" }}>
              {FAQS.map((f, i) => (
                <div key={f.q} style={{ borderBottom: "1px solid var(--line)" }}>
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    aria-expanded={openFaq === i}
                    className="flex w-full items-start justify-between gap-8 py-5 text-left"
                  >
                    <span className="text-[16px] font-medium leading-[1.5] text-fg">
                      {f.q}
                    </span>
                    <span
                      className="mt-1 shrink-0 text-fg-3"
                      style={{
                        transition: "color var(--dur-fast) var(--ease-standard)",
                      }}
                    >
                      <Icon name={openFaq === i ? "minus" : "plus"} size={16} />
                    </span>
                  </button>
                  {openFaq === i && (
                    <p className="max-w-[68ch] pb-6 text-[15px] leading-[1.7] text-fg-2">
                      {f.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Close ────────────────────────────────────────────── */}
      <section className="border-t" style={{ borderTopColor: "var(--line)" }}>
        <div className="mx-auto max-w-[1180px] px-6 py-28 lg:px-10">
          <h2 className="max-w-[22ch] text-fg">
            Start on the free plan and find out whether we are any good.
          </h2>
          <p className="mt-6 max-w-[50ch] text-[17px] leading-[1.6] text-fg-2">
            1,000 scans a month, all eleven threat types, no card.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/sign-up" className="btn btn--primary">
              Get an API key
            </Link>
            <Link href="/docs" className="btn btn--ghost">
              Read the docs
              <Icon name="arrowRight" size={15} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
