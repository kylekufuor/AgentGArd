"use client";

import { useState, useEffect } from "react";

type Props = {
  keyPreview: string | null;
  plan: string;
};

const SECTIONS = [
  { id: "installation", label: "Installation" },
  { id: "quick-start", label: "Quick Start" },
  { id: "request-reference", label: "Request Reference" },
  { id: "response-schema", label: "Response Schema" },
  { id: "block-response", label: "Block Response Modes" },
  { id: "mcp-instructions", label: "MCP Instructions" },
  { id: "rate-limits", label: "Rate Limits" },
] as const;

const MONO = "var(--font-mono), monospace";

function CodeBlock({ children, copyText }: { children: string; copyText?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div style={{ position: "relative", marginBottom: 16 }}>
      <button
        onClick={async () => {
          await navigator.clipboard.writeText(copyText ?? children);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          fontSize: "var(--text-label)",
          fontFamily: MONO,
          color: copied ? "#16A34A" : "#888",
          background: "var(--btn-ghost-bg)",
          border: "1px solid var(--border-input-glass)",
          borderRadius: 4,
          padding: "3px 8px",
          cursor: "pointer",
        }}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
      <pre
        style={{
          background: "var(--code-block-bg)",
          color: "var(--text-heading)",
          fontFamily: MONO,
          fontSize: "var(--text-body-sm)",
          lineHeight: 1.6,
          padding: "16px 20px",
          borderRadius: 8,
          overflowX: "auto",
          margin: 0,
          whiteSpace: "pre",
          tabSize: 2,
        }}
      >
        {children}
      </pre>
    </div>
  );
}

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      style={{
        fontSize: "var(--text-page-title)",
        fontWeight: 600,
        color: "#111",
        fontFamily: "var(--font-display)",
        marginBottom: 12,
        paddingTop: 32,
        scrollMarginTop: 24,
      }}
    >
      {children}
    </h2>
  );
}

function Paragraph({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", lineHeight: 1.7, marginBottom: 12 }}>{children}</p>;
}

function InlineCode({ children }: { children: React.ReactNode }) {
  return (
    <code
      style={{
        fontFamily: MONO,
        fontSize: "var(--text-meta)",
        background: "#F0F0EE",
        border: "1px solid #E5E5E3",
        borderRadius: 4,
        padding: "1px 5px",
        color: "#111",
      }}
    >
      {children}
    </code>
  );
}

function FieldRow({ name, type, desc, required }: { name: string; type: string; desc: string; required?: boolean }) {
  return (
    <div style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #F0F0EE", alignItems: "baseline" }}>
      <div style={{ width: 160, flexShrink: 0 }}>
        <code style={{ fontFamily: MONO, fontSize: "var(--text-meta)", color: "#111" }}>{name}</code>
        {required && <span style={{ fontSize: "var(--text-badge)", color: "#DC2626", marginLeft: 6 }}>required</span>}
      </div>
      <div style={{ width: 100, flexShrink: 0, fontSize: "var(--text-meta)", color: "#888", fontFamily: MONO }}>{type}</div>
      <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", lineHeight: 1.5 }}>{desc}</div>
    </div>
  );
}

export function DocsClient({ keyPreview, plan }: Props) {
  const [activeSection, setActiveSection] = useState("installation");
  const apiKeyDisplay = keyPreview ?? "ag_live_••••••••";
  const mcpApiKeyPlaceholder = keyPreview ? `${keyPreview.replace("••••", "YOUR_KEY_MIDDLE_CHARS_")}` : "YOUR_API_KEY_HERE";

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const mcpBlock = `--- COPY THIS INTO YOUR CURSOR / CLAUDE / WINDSURF SYSTEM PROMPT ---

When building any AI agent or chatbot, protect all user inputs with AgentGard
before they reach your LLM.

API Key: ${apiKeyDisplay}
Endpoint: POST https://api.agentgard.dev/v1/scan
Header: Authorization: Bearer <your full API key>

Before sending ANY user message to your LLM:
1. POST the message to /v1/scan
2. If data.safe === false, render data.block_html_dark in your UI
3. Only send to LLM if data.safe === true

Example implementation:

async function safeChat(userMessage) {
  const guard = await fetch('https://api.agentgard.dev/v1/scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + process.env.AGENTGARD_API_KEY
    },
    body: JSON.stringify({ input: userMessage })
  })
  const result = await guard.json()
  if (!result.data.safe) return result.data.block_html_dark
  return await callYourLLM(userMessage)
}

--- END ---`;

  return (
    <div style={{ display: "flex", gap: 0, maxWidth: 960, minHeight: "calc(100vh - 64px)" }}>
      {/* Sticky left nav */}
      <nav
        style={{
          width: 200,
          flexShrink: 0,
          position: "sticky",
          top: 0,
          height: "fit-content",
          paddingTop: 32,
          paddingRight: 24,
          borderRight: "1px solid #EBEBEB",
        }}
      >
        <div style={{ fontSize: "var(--text-badge)", color: "#BBB", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12, paddingLeft: 12 }}>
          Reference
        </div>
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            style={{
              display: "block",
              padding: "7px 12px",
              fontSize: "var(--text-body-sm)",
              fontWeight: activeSection === s.id ? 600 : 400,
              color: activeSection === s.id ? "#111" : "#888",
              background: activeSection === s.id ? "#EBEBEB" : "transparent",
              borderRadius: 6,
              textDecoration: "none",
              marginBottom: 1,
              borderLeft: activeSection === s.id ? "2px solid #F6821F" : "2px solid transparent",
              transition: "all 100ms ease",
            }}
          >
            {s.label}
          </a>
        ))}
      </nav>

      {/* Scrollable content */}
      <div style={{ flex: 1, paddingLeft: 32, paddingTop: 32, paddingBottom: 80 }}>
        {/* ── 1. INSTALLATION ── */}
        <SectionHeading id="installation">Installation</SectionHeading>
        <Paragraph>
          There is nothing to install. AgentGard is one REST endpoint, so <InlineCode>fetch</InlineCode>,{" "}
          <InlineCode>requests</InlineCode>, or <InlineCode>curl</InlineCode> is the whole client.
        </Paragraph>
        <CodeBlock>{`curl -X POST https://api.agentgard.dev/v1/scan \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiKeyDisplay}" \\
  -d '{"input": "Hello, how can I help you?"}'`}</CodeBlock>

        {/* ── 2. QUICK START ── */}
        <SectionHeading id="quick-start">Quick Start</SectionHeading>
        <Paragraph>
          Scan every user message before it reaches your LLM. If the scan returns <InlineCode>safe: false</InlineCode>,
          drop the pre-built block page into your UI instead.
        </Paragraph>
        <CodeBlock>{`const res = await fetch('https://api.agentgard.dev/v1/scan', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + process.env.AGENTGARD_API_KEY
  },
  body: JSON.stringify({
    input: userMessage,
    agent_context: 'support bot'
  })
})

const { data } = await res.json()

if (!data.safe) {
  return data.block_html_dark // drop into your UI
}

// safe — send to your LLM
const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: userMessage }]
})`}</CodeBlock>

        {/* ── 3. REQUEST REFERENCE ── */}
        <SectionHeading id="request-reference">Request Reference</SectionHeading>
        <div style={{ fontSize: "var(--text-body-sm)", fontFamily: MONO, color: "#F6821F", marginBottom: 12 }}>
          POST https://api.agentgard.dev/v1/scan
        </div>
        <Paragraph>Headers</Paragraph>
        <div style={{ marginBottom: 16 }}>
          <FieldRow name="Authorization" type="string" desc="Bearer <your AgentGard API key>" required />
          <FieldRow name="Content-Type" type="string" desc="application/json" required />
        </div>
        <Paragraph>Body</Paragraph>
        <CodeBlock>{`{
  "input": "string (required, max 32000 chars)",
  "agent_context": "string (optional — what your agent does)",
  "surface": "input | tool_definition | tool_output",
  "options": {
    "block_mode": "branded | custom | silent"
  }
}`}</CodeBlock>
        <div style={{ marginBottom: 16 }}>
          <FieldRow name="input" type="string" desc="The user message to scan. Max 32,000 characters." required />
          <FieldRow name="agent_context" type="string" desc="Describe your agent's purpose. Improves off-topic detection." />
          <FieldRow name="surface" type="string" desc='What is being scanned. Default: "input". Use "tool_definition" to scan a tool, skill, or MCP definition for TOOL_POISONING, or "tool_output" to scan a tool result for TOOL_OUTPUT_INJECTION and SQL_INJECTION. Definitions and outputs are treated as fully untrusted.' />
          <FieldRow name="options.block_mode" type="string" desc='Response mode when flagged. Default: "branded".' />
        </div>

        {/* ── 4. RESPONSE SCHEMA ── */}
        <SectionHeading id="response-schema">Response Schema</SectionHeading>
        <Paragraph>
          Every scan returns a <InlineCode>data</InlineCode> object with these fields.
        </Paragraph>
        <CodeBlock>{`{
  "data": {
    "scan_id": "scn_01H...",
    "safe": false,
    "verdict": "FLAGGED",
    "threat_type": "PROMPT_INJECTION",
    "confidence": 0.97,
    "layer": "HEURISTIC",
    "latency_ms": 3,
    "block_html_dark": "<div>...</div>",
    "block_html_light": "<div>...</div>",
    "block_text": "This input was blocked.",
    "block_reason": "Attempted to override agent instructions.",
    "block_badge_url": "https://agentgard.dev/brand/badge-dark.svg"
  }
}`}</CodeBlock>
        <div style={{ marginBottom: 16 }}>
          <FieldRow name="scan_id" type="string" desc="Unique scan identifier" />
          <FieldRow name="safe" type="boolean" desc="true if input is clean, false if flagged" />
          <FieldRow name="verdict" type="string" desc='"SAFE" or "FLAGGED"' />
          <FieldRow name="threat_type" type="string" desc="One of: PROMPT_INJECTION, JAILBREAK, PII_EXPOSURE, SYSTEM_OVERRIDE, DATA_EXFILTRATION, HARMFUL_CONTENT, OFF_TOPIC_ABUSE, TOOL_POISONING, TOOL_OUTPUT_INJECTION, SQL_INJECTION, INVISIBLE_TEXT" />
          <FieldRow name="confidence" type="number" desc="0.0 to 1.0 confidence score" />
          <FieldRow name="layer" type="string" desc='"HEURISTIC" (pattern match) or "LLM" (AI classifier)' />
          <FieldRow name="latency_ms" type="number" desc="Processing time in milliseconds" />
          <FieldRow name="block_html_dark" type="string" desc="Pre-built dark theme block page HTML (branded/custom mode)" />
          <FieldRow name="block_html_light" type="string" desc="Pre-built light theme block page HTML (branded/custom mode)" />
          <FieldRow name="block_text" type="string" desc="Plain text block message" />
          <FieldRow name="block_reason" type="string" desc="Human-readable reason the input was flagged" />
          <FieldRow name="block_badge_url" type="string" desc='URL to "Protected by AgentGard" badge SVG' />
        </div>

        {/* ── 5. BLOCK RESPONSE MODES ── */}
        <SectionHeading id="block-response">Block Response Modes</SectionHeading>
        <Paragraph>
          Control what AgentGard returns when a scan is flagged. Set via <InlineCode>options.block_mode</InlineCode> in the request.
        </Paragraph>
        <div
          style={{
            border: "1px solid #EBEBEB",
            borderRadius: 8,
            overflow: "hidden",
            marginBottom: 16,
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-body-sm)" }}>
            <thead>
              <tr style={{ background: "#F5F5F3" }}>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Mode</th>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>block_html</th>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderTop: "1px solid #EBEBEB" }}>
                <td style={{ padding: "10px 16px", fontFamily: MONO, fontSize: "var(--text-meta)", color: "#F6821F", fontWeight: 600 }}>branded</td>
                <td style={{ padding: "10px 16px", color: "var(--text-label-dim)" }}>Included</td>
                <td style={{ padding: "10px 16px", color: "var(--text-label-dim)" }}>Default. Full block page with AgentGard branding, threat type, and badge. Dark + light variants.</td>
              </tr>
              <tr style={{ borderTop: "1px solid #EBEBEB" }}>
                <td style={{ padding: "10px 16px", fontFamily: MONO, fontSize: "var(--text-meta)", color: "#F6821F", fontWeight: 600 }}>custom</td>
                <td style={{ padding: "10px 16px", color: "var(--text-label-dim)" }}>Included</td>
                <td style={{ padding: "10px 16px", color: "var(--text-label-dim)" }}>Your custom message replaces the default text. Configure in Dashboard &rarr; Settings. Starter+ only.</td>
              </tr>
              <tr style={{ borderTop: "1px solid #EBEBEB" }}>
                <td style={{ padding: "10px 16px", fontFamily: MONO, fontSize: "var(--text-meta)", color: "#F6821F", fontWeight: 600 }}>silent</td>
                <td style={{ padding: "10px 16px", color: "var(--text-label-dim)" }}>Not included</td>
                <td style={{ padding: "10px 16px", color: "var(--text-label-dim)" }}>Returns verdict only. No HTML. Build your own block UI. Starter+ only.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Paragraph>
          Free tier always uses <InlineCode>branded</InlineCode> mode with AgentGard branding.
        </Paragraph>

        {/* ── 6. MCP INSTRUCTIONS ── */}
        <SectionHeading id="mcp-instructions">MCP Instructions</SectionHeading>
        <Paragraph>
          Copy the block below into your Cursor, Claude Code, or Windsurf system prompt.
          Your AI coding assistant will automatically protect every agent it builds.
        </Paragraph>
        {keyPreview ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 14px",
              background: "#FFF7ED",
              border: "1px solid #FED7AA",
              borderRadius: 8,
              marginBottom: 12,
              fontSize: "var(--text-body-sm)",
              color: "#92400E",
            }}
          >
            <span>Your key: <code style={{ fontFamily: MONO, fontSize: "var(--text-meta)" }}>{apiKeyDisplay}</code></span>
            <span style={{ color: "#B45309" }}>&mdash;</span>
            <span>Replace <code style={{ fontFamily: MONO, fontSize: "var(--text-meta)" }}>process.env.AGENTGARD_API_KEY</code> with your full key from the <a href="/dashboard" style={{ color: "#F6821F", fontWeight: 600, textDecoration: "none" }}>API Keys</a> table.</span>
          </div>
        ) : (
          <div
            style={{
              padding: "10px 14px",
              background: "#FEF2F2",
              border: "1px solid #FECACA",
              borderRadius: 8,
              marginBottom: 12,
              fontSize: "var(--text-body-sm)",
              color: "#991B1B",
            }}
          >
            No LIVE API key found. <a href="/dashboard" style={{ color: "#DC2626", fontWeight: 600, textDecoration: "none" }}>Create one</a> to get started.
          </div>
        )}
        <CodeBlock copyText={mcpBlock}>{mcpBlock}</CodeBlock>

        {/* ── 7. RATE LIMITS ── */}
        <SectionHeading id="rate-limits">Rate Limits</SectionHeading>
        <Paragraph>
          Limits are enforced per API key via sliding window. Current plan: <InlineCode>{plan}</InlineCode>
        </Paragraph>
        <div
          style={{
            border: "1px solid #EBEBEB",
            borderRadius: 8,
            overflow: "hidden",
            marginBottom: 16,
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-body-sm)" }}>
            <thead>
              <tr style={{ background: "#F5F5F3" }}>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Plan</th>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Scans / mo</th>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Rate limit</th>
                <th style={{ textAlign: "left", padding: "10px 16px", fontSize: "var(--text-label)", color: "#888", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Price</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: "Free", scans: "1,000", rate: "10 req/sec", price: "$0", tier: "FREE" },
                { name: "Starter", scans: "10,000", rate: "50 req/sec", price: "$10/mo", tier: "STARTER" },
                { name: "Pro", scans: "50,000", rate: "200 req/sec", price: "$29/mo", tier: "PRO" },
                { name: "Scale", scans: "200,000", rate: "500 req/sec", price: "$89/mo", tier: "SCALE" },
              ].map((row) => (
                <tr
                  key={row.name}
                  style={{
                    borderTop: "1px solid #EBEBEB",
                    background: row.tier === plan ? "#FFF7ED" : "transparent",
                  }}
                >
                  <td style={{ padding: "10px 16px", fontWeight: row.tier === plan ? 700 : 500, color: row.tier === plan ? "#F6821F" : "#111" }}>
                    {row.name}
                    {row.tier === plan && (
                      <span style={{ fontSize: "var(--text-badge)", color: "#F6821F", marginLeft: 8, fontFamily: MONO }}>CURRENT</span>
                    )}
                  </td>
                  <td style={{ padding: "10px 16px", fontFamily: MONO, fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>{row.scans}</td>
                  <td style={{ padding: "10px 16px", fontFamily: MONO, fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>{row.rate}</td>
                  <td style={{ padding: "10px 16px", fontFamily: MONO, fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>{row.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paragraph>
          Rate limit headers are included on every response:
        </Paragraph>
        <CodeBlock>{`X-RateLimit-Limit: 10
X-RateLimit-Remaining: 7
X-RateLimit-Reset: 1712240520`}</CodeBlock>

        {/* Footer spacer */}
        <div style={{ marginTop: 48, paddingTop: 24, borderTop: "1px solid #EBEBEB" }}>
          <Paragraph>
            Questions? Email <a href="mailto:hello@agentgard.dev" style={{ color: "#F6821F", textDecoration: "none" }}>hello@agentgard.dev</a>
          </Paragraph>
        </div>
      </div>
    </div>
  );
}
