const ENTRIES = [
  {
    version: "1.0.0",
    date: "April 2026",
    title: "Initial release",
    items: [
      "Core scan API \u2014 POST /v1/scan with full heuristic + LLM detection pipeline",
      "Two-layer detection engine: regex heuristics (sub-5ms) + Claude Haiku classifier",
      "Seven threat classes: PROMPT_INJECTION, JAILBREAK, PII_EXPOSURE, SYSTEM_OVERRIDE, DATA_EXFILTRATION, HARMFUL_CONTENT, OFF_TOPIC_ABUSE",
      "Dashboard with scan history, usage metrics, and API key management",
      "Four pricing plans: Free (1k scans), Starter ($10), Pro ($29), Scale ($89)",
      "CLI tool: agentgard scan, test, keys, usage commands",
      "Rate limiting via Upstash Redis with per-plan sliding windows",
      "\u201CProtected by AgentGard\u201D embeddable trust badge",
      "Verify page: public transparency page for badge link destinations",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="bg-[#111] pt-32 pb-28">
      <div className="max-w-2xl mx-auto px-6">
        <h1 className="text-4xl font-bold text-white tracking-tight mb-3">Changelog</h1>
        <p className="text-[#888] mb-14">New updates and improvements to AgentGard.</p>

        <div className="space-y-16">
          {ENTRIES.map((e) => (
            <article key={e.version} className="relative pl-8 border-l-2 border-[#F6821F]">
              <div className="absolute left-[-7px] top-1 w-3 h-3 rounded-full bg-[#F6821F]" />
              <div className="flex items-center gap-3 mb-4">
                <span className="text-[11px] font-mono font-bold text-[#F6821F] bg-[#F6821F]/10 px-2.5 py-1 rounded-md">v{e.version}</span>
                <span className="text-[13px] text-[#888]">{e.date}</span>
              </div>
              <h2 className="text-xl font-bold text-white mb-5">{e.title}</h2>
              <ul className="space-y-2.5">
                {e.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13px] text-[#888]">
                    <span className="text-[#F6821F] mt-0.5 shrink-0">+</span>
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
