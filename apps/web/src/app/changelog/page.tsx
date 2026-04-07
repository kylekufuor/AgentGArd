"use client";

import Link from "next/link";

const ENTRIES = [
  {
    version: "1.0.0",
    date: "April 2026",
    title: "Initial release",
    items: [
      "Core scan API — POST /v1/scan with full heuristic + LLM detection pipeline",
      "Two-layer detection engine: regex heuristics (sub-5ms) + Claude Haiku classifier",
      "Seven threat classes: PROMPT_INJECTION, JAILBREAK, PII_EXPOSURE, SYSTEM_OVERRIDE, DATA_EXFILTRATION, HARMFUL_CONTENT, OFF_TOPIC_ABUSE",
      "Dashboard with scan history, usage metrics, and API key management",
      "Four pricing plans: Free (1k scans), Starter ($10), Pro ($29), Scale ($89)",
      "CLI tool: agentgard scan, test, keys, usage commands",
      "Rate limiting via Upstash Redis with per-plan sliding windows",
      'Trust badge: "Protected by AgentGard" embeddable badge for customer-facing apps',
      "Verify page: public transparency page for badge link destinations",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <main className="min-h-screen bg-[#fafaf8]">
      <div className="max-w-2xl mx-auto px-6 pt-20 pb-32">
        <Link href="/" className="text-sm text-[#6b7280] hover:text-[#111] transition-colors">
          &larr; Back
        </Link>

        <h1 className="text-4xl font-bold text-[#111] mt-6 mb-2">Changelog</h1>
        <p className="text-[#6b7280] mb-12">
          New updates and improvements to AgentGard.
        </p>

        <div className="space-y-12">
          {ENTRIES.map((entry) => (
            <article key={entry.version} className="relative pl-8 border-l-2 border-[#F6821F]">
              <div className="absolute left-[-7px] top-0 w-3 h-3 rounded-full bg-[#F6821F]" />
              <div className="flex items-center gap-3 mb-3">
                <span className="text-sm font-mono font-bold text-[#F6821F] bg-orange-50 px-2 py-0.5 rounded">
                  v{entry.version}
                </span>
                <span className="text-sm text-[#6b7280]">{entry.date}</span>
              </div>
              <h2 className="text-xl font-bold text-[#111] mb-4">{entry.title}</h2>
              <ul className="space-y-2">
                {entry.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[#374151]">
                    <svg className="w-4 h-4 text-[#F6821F] mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
