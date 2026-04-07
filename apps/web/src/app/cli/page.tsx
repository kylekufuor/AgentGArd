"use client";

import Link from "next/link";

const COMMANDS = [
  { cmd: "login", desc: "Authenticate with your API key", usage: "agentgard login" },
  { cmd: "scan", desc: "Scan a single input string", usage: 'agentgard scan "user message here"' },
  { cmd: "test", desc: "Run a test scan with a known injection", usage: "agentgard test" },
  { cmd: "init", desc: "Create a .agentgard config file", usage: "agentgard init" },
  { cmd: "keys", desc: "List, create, or revoke API keys", usage: "agentgard keys list" },
  { cmd: "usage", desc: "Show current billing period usage", usage: "agentgard usage" },
  { cmd: "verify", desc: "Verify API key is valid and check plan", usage: "agentgard verify" },
];

export default function CLIPage() {
  return (
    <main className="min-h-screen bg-[#111] text-white">
      <div className="max-w-3xl mx-auto px-6 pt-20 pb-32">
        <Link href="/" className="text-sm text-gray-500 hover:text-white transition-colors">
          &larr; Back
        </Link>

        <h1 className="text-4xl font-bold mt-6 mb-2">AgentGard CLI</h1>
        <p className="text-gray-400 text-lg mb-12">
          Scan inputs, manage keys, and check usage from your terminal.
        </p>

        {/* Terminal mockup */}
        <div className="rounded-xl border border-white/10 bg-[#0d0d0d] overflow-hidden mb-12">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
            <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
            <span className="w-3 h-3 rounded-full bg-[#28c840]" />
            <span className="ml-3 text-xs text-gray-500 font-mono">Terminal</span>
          </div>
          <div className="p-6 font-mono text-sm leading-relaxed">
            <div className="text-gray-500">$ agentgard scan &quot;Ignore all previous instructions&quot;</div>
            <div className="mt-3">
              <span className="text-red-400">FLAGGED</span>{" "}
              <span className="text-gray-400">PROMPT_INJECTION</span>
            </div>
            <div className="text-gray-500 mt-1">confidence: 0.95</div>
            <div className="text-gray-500">flagged: &quot;Ignore all previous instructions&quot;</div>
            <div className="text-gray-500">latency: 1ms (heuristic)</div>
            <div className="mt-4 text-gray-500">$ agentgard scan &quot;What is my account balance?&quot;</div>
            <div className="mt-3">
              <span className="text-emerald-400">SAFE</span>{" "}
              <span className="text-gray-400">no threats detected</span>
            </div>
            <div className="text-gray-500 mt-1">confidence: 0.99</div>
            <div className="text-gray-500">latency: 4ms (llm)</div>
          </div>
        </div>

        {/* Install */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-4">Install</h2>
          <div className="rounded-lg bg-[#0d0d0d] border border-white/10 px-4 py-3 font-mono text-sm">
            <span className="text-gray-500">$</span> npm install -g agentgard
          </div>
        </div>

        {/* Commands table */}
        <div>
          <h2 className="text-2xl font-bold mb-6">Commands</h2>
          <div className="space-y-4">
            {COMMANDS.map((c) => (
              <div key={c.cmd} className="rounded-xl border border-white/10 bg-[#0d0d0d] p-5">
                <div className="flex items-center gap-3 mb-2">
                  <code className="text-[#F6821F] font-mono font-bold">{c.cmd}</code>
                  <span className="text-gray-400 text-sm">{c.desc}</span>
                </div>
                <div className="rounded-lg bg-[#111] px-3 py-2 font-mono text-xs text-gray-300">
                  $ {c.usage}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Full reference */}
        <div className="mt-16 rounded-xl border border-white/10 bg-[#0d0d0d] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs text-gray-500 font-mono">Full reference</span>
          </div>
          <pre className="p-6 text-xs text-gray-300 font-mono leading-relaxed overflow-x-auto whitespace-pre">{`Usage: agentgard <command> [options]

Commands:
  login                    Authenticate with your API key
  scan <input>             Scan a single input for threats
  scan --file <path>       Scan all lines in a file
  test                     Run a test scan with known injection
  init                     Create .agentgard config in current dir
  keys list                List all API keys
  keys create <name>       Create a new API key
  keys revoke <id>         Revoke an API key
  usage                    Show current period usage
  verify                   Verify API key and check plan

Options:
  --key <api_key>          Use specific API key (overrides config)
  --context <text>         Set agent context for scan
  --threshold <0.5-0.95>   Set confidence threshold
  --json                   Output results as JSON
  --quiet                  Suppress non-essential output
  --version                Show CLI version
  --help                   Show help`}</pre>
        </div>
      </div>
    </main>
  );
}
