import Link from "next/link";
import { Icon } from "@/components/Icon";

const FACTS = [
  { k: "Company", v: "Kufgroup LLC" },
  { k: "Based in", v: "Dallas, Texas" },
  { k: "Founded", v: "2026" },
  { k: "Contact", v: "hello@agentgard.dev" },
];

export default function AboutPage() {
  return (
    <>
      <section className="pb-16 pt-40">
        <div className="mx-auto max-w-[1180px] px-6 lg:px-10">
          <div className="eyebrow mb-5">About</div>
          <h1 className="max-w-[18ch] text-fg">
            We scan the things nobody else is scanning.
          </h1>
          <p className="mt-7 max-w-[62ch] text-[18px] leading-[1.6] text-fg-2">
            AgentGard started because an agent we were building loaded an MCP
            server with a paragraph of hidden instructions in one of its tool
            descriptions. Every scanner we tried looked at the user message and
            pronounced it safe. It was safe. The attack was somewhere else
            entirely.
          </p>
        </div>
      </section>

      <section
        className="border-t"
        style={{ background: "var(--ink-950)", borderTopColor: "var(--line)" }}
      >
        <div className="mx-auto max-w-[1180px] px-6 py-24 lg:px-10">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-20">
            <div>
              <div className="eyebrow mb-5">What we believe</div>
              <h2 className="text-fg">Security that slows an agent down does not get used.</h2>
            </div>
            <div className="space-y-6">
              <p className="max-w-[68ch] text-[16px] leading-[1.75] text-fg-2">
                An agent that sends email, queries a database, or moves money is
                already taking real actions on somebody&apos;s behalf. It deserves
                a check before it acts. That check has to be fast enough that
                nobody is tempted to turn it off on the busy path, which is why
                the pattern layer is bounded at five milliseconds and why a model
                only gets involved when the patterns genuinely cannot decide.
              </p>
              <p className="max-w-[68ch] text-[16px] leading-[1.75] text-fg-2">
                We also think a scanner should never take an action on your
                behalf. AgentGard returns a verdict with the exact segment that
                caused it. Blocking, logging, alerting, and escalation stay in
                your code, where your team can reason about them.
              </p>
              <p className="max-w-[68ch] text-[16px] leading-[1.75] text-fg-3">
                Raw input never leaves the request. We keep a SHA-256 hash and
                the verdict, and nothing is used to train anything.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t" style={{ borderTopColor: "var(--line)" }}>
        <div className="mx-auto max-w-[1180px] px-6 py-24 lg:px-10">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-20">
            <div>
              <div className="eyebrow mb-5">The team</div>
              <h2 className="text-fg">Small, and staying that way for now.</h2>
              <p className="mt-6 max-w-[44ch] text-[16px] leading-[1.7] text-fg-2">
                A handful of engineers in Dallas and a regression suite that runs
                every canonical attack we know about on every build. If you write
                to us, an engineer reads it.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="mailto:hello@agentgard.dev" className="btn btn--primary">
                  <Icon name="mail" size={15} />
                  Get in touch
                </a>
                <Link href="/changelog" className="btn btn--ghost">
                  See what we ship
                </Link>
              </div>
            </div>
            <dl style={{ borderTop: "1px solid var(--line)" }}>
              {FACTS.map((f) => (
                <div
                  key={f.k}
                  className="flex items-baseline justify-between gap-8 py-4"
                  style={{ borderBottom: "1px solid var(--line)" }}
                >
                  <dt className="eyebrow">{f.k}</dt>
                  <dd className="mono text-[14px] text-fg-2">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section
        className="border-t"
        style={{ background: "var(--ink-950)", borderTopColor: "var(--line)" }}
      >
        <div className="mx-auto max-w-[1180px] px-6 py-28 lg:px-10">
          <h2 className="max-w-[22ch] text-fg">
            Try it against your own tool definitions.
          </h2>
          <p className="mt-6 max-w-[50ch] text-[17px] leading-[1.6] text-fg-2">
            Paste one into the quick start and see what comes back. It takes
            about two minutes.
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
