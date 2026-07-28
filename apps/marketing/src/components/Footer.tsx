import Link from "next/link";
import { GardMark } from "@/components/Icon";

const COLS = [
  {
    title: "Product",
    links: [
      { href: "/pricing", label: "Pricing" },
      { href: "/mcp", label: "MCP server" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Developers",
    links: [
      { href: "/docs", label: "Docs" },
      { href: "/docs/scan", label: "API reference" },
      { href: "/changelog", label: "Changelog" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export function Footer() {
  return (
    <footer
      className="border-t"
      style={{ background: "var(--ink-950)", borderTopColor: "var(--line)" }}
    >
      <div className="mx-auto max-w-[1180px] px-6 py-16 lg:px-10">
        <div className="flex flex-col gap-14 md:flex-row md:gap-24">
          <div className="shrink-0 md:max-w-[280px]">
            <Link href="/" className="mb-4 flex items-center gap-2.5">
              <GardMark size={18} />
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-fg">
                AgentGard
              </span>
            </Link>
            <p className="text-[14px] leading-[1.65] text-fg-3">
              Scanning for agents that load their instructions at runtime.
              Built in Dallas by Kufgroup LLC.
            </p>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-10 sm:grid-cols-3">
            {COLS.map((col) => (
              <div key={col.title}>
                <h2 className="eyebrow mb-4">{col.title}</h2>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="navlink text-[14px] text-fg-2"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div
          className="mt-16 flex flex-col items-start justify-between gap-3 border-t pt-6 sm:flex-row sm:items-center"
          style={{ borderTopColor: "var(--line)" }}
        >
          <span className="text-[13px] text-fg-3">
            &copy; 2026 Kufgroup LLC
          </span>
          <div className="flex items-center gap-6">
            <a
              href="mailto:hello@agentgard.dev"
              className="navlink text-[13px]"
            >
              hello@agentgard.dev
            </a>
            <a
              href="https://status.agentgard.dev"
              className="navlink text-[13px]"
            >
              Status
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
