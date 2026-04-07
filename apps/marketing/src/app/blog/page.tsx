import Link from "next/link";
import { AnimatedGrid } from "@/components/AnimatedGrid";

const POSTS = [
  { title: "Why Every AI Agent Needs a Security Layer in 2026", sub: "Prompt injection is the #1 vulnerability in production agents. Here\u2019s what you need to know.", date: "March 28, 2026", slug: "why-every-agent-needs-security" },
  { title: "The Indirect Prompt Injection Problem", sub: "How attackers hide malicious instructions in documents, emails, and web pages your agent reads.", date: "March 14, 2026", slug: "indirect-prompt-injection" },
  { title: "AgentGard + LangChain: A 5-Minute Integration Guide", sub: "How to scan every LangChain agent input with three lines of code.", date: "March 7, 2026", slug: "agentgard-langchain-guide" },
];

export default function BlogIndex() {
  return (
    <div className="bg-[#111]">
      {/* Hero with animated grid */}
      <div className="relative overflow-hidden pt-32 pb-16">
        <AnimatedGrid />
        <div className="relative z-10 max-w-4xl mx-auto px-6">
          <h1 className="text-4xl font-bold text-white tracking-tight mb-3">Blog</h1>
          <p className="text-[#888] text-lg">Security research, integration guides, and practical tips for agent builders.</p>
        </div>
      </div>
      <div className="max-w-4xl mx-auto px-6 pb-28">
        <div className="space-y-5">
          {POSTS.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="block bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-8 hover:shadow-md hover:border-[#F6821F]/30 transition-all">
              <div className="text-[11px] text-[#888] mb-2">{p.date}</div>
              <h2 className="text-lg font-bold text-white mb-2 tracking-tight">{p.title}</h2>
              <p className="text-[13px] text-[#888] leading-relaxed">{p.sub}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
