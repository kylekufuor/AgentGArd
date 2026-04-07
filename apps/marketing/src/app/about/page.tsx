import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="bg-[#fafaf8] min-h-screen pt-24">
      {/* Header — two column */}
      <section className="max-w-[1000px] mx-auto px-8 py-16">
        <div className="text-[12px] font-mono text-[#999] mb-4">/about us</div>
        <div className="grid md:grid-cols-2 gap-12 items-start">
          <h1 className="text-[2rem] md:text-[2.4rem] font-bold text-[#111] tracking-tight leading-[1.15]">
            We protect AI agents from prompt injection
          </h1>
          <p className="text-[15px] text-[#666] leading-[1.7]">
            The agentic web is powerful and unpredictable. AgentGard delivers fast, reliable
            input scanning for AI agents, making it easy for developers to ship agents that
            are safe by default — from prototype to production.
          </p>
        </div>
      </section>

      {/* Hero banner */}
      <section className="max-w-[1000px] mx-auto px-8 pb-20">
        <div className="rounded-2xl overflow-hidden relative bg-gradient-to-br from-[#F6821F]/20 via-[#F6821F]/10 to-[#fafaf8] border border-[#e5e5e3] h-[320px] flex items-center justify-center">
          <div className="text-center relative z-10">
            <div className="text-[12px] font-mono text-[#999] uppercase tracking-widest mb-3">WE ARE THE</div>
            <h2 className="text-[2.2rem] md:text-[2.8rem] font-bold text-[#111] tracking-tight leading-[1.1]">
              Security Layer<br />
              <span className="text-[#F6821F]">for AI Agents</span>
            </h2>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="max-w-[600px] mx-auto px-8 py-20 text-center">
        <div className="text-[12px] font-mono text-[#999] mb-4">/our mission</div>
        <h2 className="text-[2rem] md:text-[2.3rem] font-bold text-[#111] tracking-tight leading-[1.15] mb-5">
          Protect every agent before it goes to production
        </h2>
        <p className="text-[15px] text-[#666] leading-[1.7]">
          Our mission is to make agent security effortless. We believe every AI agent
          that takes real actions — sending emails, querying databases, processing payments —
          deserves a security layer that catches threats before they cause damage.
          We prioritize speed, accuracy, and zero-config simplicity.
        </p>
      </section>

      {/* CTA banner */}
      <section className="max-w-[1000px] mx-auto px-8 pb-20">
        <div className="rounded-2xl overflow-hidden relative bg-gradient-to-br from-[#F6821F]/15 via-[#F6821F]/8 to-[#fafaf8] border border-[#e5e5e3] py-16 px-8 text-center">
          <h2 className="text-[2rem] md:text-[2.3rem] font-bold text-[#111] tracking-tight leading-[1.15] mb-3">
            Protect your agent with AgentGard.
          </h2>
          <p className="text-[15px] text-[#666] mb-7">One API call. Works with any LLM.</p>
          <Link href="/docs" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#111] text-[#111] text-[14px] font-medium hover:bg-[#111] hover:text-white transition-colors">
            Explore docs
          </Link>
        </div>
      </section>

      {/* Team */}
      <section className="max-w-[1000px] mx-auto px-8 py-16 border-t border-[#e5e5e3]">
        <div className="text-[12px] font-mono text-[#999] mb-4">/team</div>
        <div className="grid md:grid-cols-2 gap-12 items-start mb-10">
          <h2 className="text-[2rem] md:text-[2.2rem] font-bold text-[#111] tracking-tight leading-[1.15]">
            A focused team building the future of agent security
          </h2>
          <p className="text-[15px] text-[#666] leading-[1.7]">
            We&apos;re a small team of builders obsessed with making AI agents safer.
            We move fast, ship daily, and stay focused on one thing: catching every
            prompt injection before it causes damage.
          </p>
        </div>
        <a href="mailto:hello@agentgard.dev" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#111] text-white text-[14px] font-medium hover:bg-[#333] transition-colors mb-12">
          Get in touch
        </a>

        {/* Location cards */}
        <div className="grid sm:grid-cols-3 gap-5">
          {[
            { city: "Dallas", label: "Headquarters" },
            { city: "Remote", label: "Engineering" },
            { city: "Worldwide", label: "Community" },
          ].map((loc) => (
            <div key={loc.city} className="rounded-2xl overflow-hidden border border-[#e5e5e3] bg-gradient-to-br from-[#F6821F]/8 to-[#fafaf8] relative h-[200px] flex flex-col justify-between p-5">
              <span className="text-[12px] font-semibold text-[#F6821F]">{loc.city}</span>
              <div>
                <div className="text-[13px] text-[#999]">{loc.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-[1000px] mx-auto px-8 py-20">
        <div className="rounded-2xl overflow-hidden relative bg-gradient-to-br from-[#F6821F]/20 via-[#F6821F]/10 to-[#fafaf8] border border-[#e5e5e3] py-20 px-8 text-center">
          <h2 className="text-[2rem] md:text-[2.5rem] font-bold text-[#111] tracking-tight leading-[1.15] mb-3">
            Protect your agents with<br />real-time scanning.
          </h2>
          <div className="flex items-center justify-center gap-4 mt-8">
            <Link href="/docs" className="text-[14px] text-[#111] font-medium hover:text-[#F6821F] transition-colors">Explore API Docs &rarr;</Link>
            <Link href="/sign-up" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#111] text-white text-[14px] font-medium hover:bg-[#333] transition-colors">
              Try it out
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
