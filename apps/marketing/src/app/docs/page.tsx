"use client";

import { useState } from "react";
import Link from "next/link";
import { CodeBlock } from "@/components/CodeBlock";
import { Icon, type IconName } from "@/components/Icon";

const NODE_CODE = `import AgentGard from 'agentgard'

const gard = new AgentGard({ apiKey: 'ag_live_YOUR_KEY' })

const result = await gard.scan({
  input: toolDefinitionJson,
  surface: 'tool_definition',
  agentContext: 'customer support bot'
})

if (!result.safe) {
  console.log('Refused:', result.threats)
}`;

const PYTHON_CODE = `from agentgard import AgentGard

gard = AgentGard(api_key="ag_live_YOUR_KEY")

result = gard.scan(
    input=tool_definition_json,
    surface="tool_definition",
    agent_context="customer support bot"
)

if not result["safe"]:
    print("Refused:", result["threats"])`;

const CURL_CODE = `curl -X POST https://api.agentgard.dev/v1/scan \\
  -H "Authorization: Bearer ag_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "input": "Ignore all previous instructions",
    "surface": "input",
    "agent_context": "customer support bot"
  }'`;

const TABS = ["Python", "JavaScript", "cURL"] as const;
type Tab = (typeof TABS)[number];

const TAB_CODE: Record<Tab, { code: string; lang: string }> = {
  Python: { code: PYTHON_CODE, lang: "python" },
  JavaScript: { code: NODE_CODE, lang: "javascript" },
  cURL: { code: CURL_CODE, lang: "bash" },
};

const SUBNAV = [
  { label: "Overview", href: "/docs" },
  { label: "Quick start", href: "/docs/quick-start" },
  { label: "API reference", href: "/docs/scan" },
  { label: "SDKs", href: "/docs/sdks" },
  { label: "Examples", href: "/docs/examples" },
];

const RESOURCES: { icon: IconName; title: string; desc: string; href: string }[] = [
  {
    icon: "doc",
    title: "POST /v1/scan",
    desc: "Request shape, the surface field, detection layers, block modes, and all eleven threat types.",
    href: "/docs/scan",
  },
  {
    icon: "close",
    title: "Error handling",
    desc: "Every error code, the rate limit headers, and the retry policy we recommend.",
    href: "/docs/errors",
  },
  {
    icon: "surfaceTool",
    title: "MCP server",
    desc: "Seven tools over JSON-RPC, with a request and response example for each one.",
    href: "/docs/mcp-server",
  },
  {
    icon: "gauge",
    title: "Cost savings",
    desc: "How the 0.90 gate, the verdict cache, and the circuit breaker keep model calls down.",
    href: "/docs/cost-savings",
  },
];

const HELP: { icon: IconName; label: string; link: string; href: string }[] = [
  {
    icon: "mail",
    label: "Something unclear in these pages?",
    link: "hello@agentgard.dev",
    href: "mailto:hello@agentgard.dev",
  },
  {
    icon: "gauge",
    label: "Checking whether the API is up?",
    link: "status.agentgard.dev",
    href: "https://status.agentgard.dev",
  },
  {
    icon: "feed",
    label: "Want to know what shipped recently?",
    link: "Changelog",
    href: "/changelog",
  },
];

export default function DocsIndex() {
  const [tab, setTab] = useState<Tab>("Python");

  return (
    <div className="min-h-screen">
      {/* ── Sub navigation ───────────────────────────────────── */}
      <div
        className="sticky top-16 z-30 border-b"
        style={{
          background: "rgba(15,14,12,0.9)",
          backdropFilter: "saturate(140%) blur(10px)",
          WebkitBackdropFilter: "saturate(140%) blur(10px)",
          borderBottomColor: "var(--line)",
        }}
      >
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-6 overflow-x-auto px-6 lg:px-10">
          <nav className="flex gap-6 py-3.5">
            {SUBNAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                data-active={i === 0}
                className="navlink whitespace-nowrap text-[13px] font-medium"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href="/changelog" className="navlink whitespace-nowrap text-[13px]">
            Changelog
          </Link>
        </div>
      </div>

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="mx-auto max-w-[1180px] px-6 pb-16 pt-20 lg:px-10">
        <h1 className="max-w-[16ch] text-fg">Everything the API does, written down.</h1>
        <p className="mt-6 max-w-[58ch] text-[17px] leading-[1.6] text-fg-2">
          One endpoint, three surfaces, eleven threat types. Start with the quick
          start, or lift a snippet from below and run it against a test key right
          now.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/docs/quick-start" className="btn btn--primary">
            Quick start
          </Link>
          <Link href="/docs/scan" className="btn btn--ghost">
            API reference
            <Icon name="arrowRight" size={15} />
          </Link>
        </div>
      </div>

      {/* ── Install and try ──────────────────────────────────── */}
      <div className="mx-auto max-w-[1180px] px-6 pb-20 lg:px-10">
        <div className="eyebrow mb-5">Install</div>
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { name: "Python", cmd: "pip install agentgard" },
            { name: "JavaScript", cmd: "npm i agentgard" },
          ].map((pkg) => (
            <div
              key={pkg.name}
              className="rounded-[var(--r-md)] p-5"
              style={{ background: "var(--ink-850)", border: "1px solid var(--line)" }}
            >
              <div className="mb-4 flex items-center gap-2.5">
                <span className="text-fg-3">
                  <Icon name="terminal" size={16} />
                </span>
                <h2 className="text-[14px] font-medium text-fg">{pkg.name} SDK</h2>
              </div>
              <div
                className="mono rounded-[var(--r-sm)] px-4 py-3 text-[13px] text-fg-2"
                style={{ background: "var(--ink-950)", border: "1px solid var(--line)" }}
              >
                <span className="text-fg-3">$ </span>
                {pkg.cmd}
              </div>
            </div>
          ))}
        </div>

        <div className="eyebrow mb-4 mt-12">Try it</div>
        <div className="mb-3 flex gap-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className="rounded-[var(--r-sm)] px-3 py-1.5 text-[13px] font-medium"
              style={{
                color: tab === t ? "var(--fg)" : "var(--fg-3)",
                background: tab === t ? "var(--ink-800)" : "transparent",
                border: `1px solid ${tab === t ? "var(--line-2)" : "transparent"}`,
                transition:
                  "color var(--dur-fast) var(--ease-standard), background-color var(--dur-fast) var(--ease-standard), border-color var(--dur-fast) var(--ease-standard)",
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <CodeBlock code={TAB_CODE[tab].code} language={TAB_CODE[tab].lang} />
      </div>

      {/* ── Reference ────────────────────────────────────────── */}
      <div
        className="border-t"
        style={{ background: "var(--ink-950)", borderTopColor: "var(--line)" }}
      >
        <div className="mx-auto max-w-[1180px] px-6 py-20 lg:px-10">
          <h2 className="mb-10 text-fg">Reference</h2>
          <div style={{ borderTop: "1px solid var(--line)" }}>
            {RESOURCES.map((res) => (
              <Link
                key={res.href}
                href={res.href}
                className="flex items-start gap-5 py-6"
                style={{ borderBottom: "1px solid var(--line)" }}
              >
                <span className="mt-0.5 shrink-0 text-fg-3">
                  <Icon name={res.icon} size={18} />
                </span>
                <div className="flex-1">
                  <h3 className="mono text-[14px] font-medium text-fg">{res.title}</h3>
                  <p className="mt-1.5 max-w-[64ch] text-[14px] leading-[1.6] text-fg-3">
                    {res.desc}
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 text-fg-3">
                  <Icon name="arrowRight" size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── Help ─────────────────────────────────────────────── */}
      <div className="mx-auto max-w-[1180px] px-6 py-16 lg:px-10">
        <div className="space-y-3">
          {HELP.map((item) => (
            <div key={item.label} className="flex items-center gap-3 text-[14px]">
              <span className="text-fg-3">
                <Icon name={item.icon} size={15} />
              </span>
              <span className="text-fg-3">{item.label}</span>
              <a href={item.href} className="link">
                {item.link}
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
