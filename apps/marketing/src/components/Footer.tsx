import Link from "next/link";

const COLS = [
  { title: "Product", links: [
    { href: "/pricing", label: "Pricing" },
    { href: "/mcp", label: "MCP" },
  ]},
  { title: "Resources", links: [
    { href: "/docs", label: "Docs" },
    { href: "/blog", label: "Blog" },
    { href: "/changelog", label: "Changelog" },
  ]},
  { title: "Legal", links: [
    { href: "/terms", label: "Terms" },
    { href: "/privacy", label: "Privacy" },
  ]},
];

export function Footer() {
  return (
    <footer className="bg-[#0b0b0b] border-t border-[#ffffff06]">
      <div className="max-w-[1100px] mx-auto px-8 py-16">
        <div className="flex flex-col md:flex-row gap-12 md:gap-20">
          <div className="md:max-w-[260px] shrink-0">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <svg width="18" height="22" viewBox="0 0 32 38" fill="none">
                <line x1="16" y1="2" x2="16" y2="0" stroke="#F6821F" strokeWidth="2" strokeLinecap="round"/>
                <rect x="4" y="2" width="24" height="15" rx="5" fill="#F6821F"/>
                <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#fff"/>
                <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#fff"/>
                <path d="M16 37C16 37 2 29 2 21L2 15 16 11 30 15 30 21C30 29 16 37 16 37Z" fill="#F6821F"/>
                <path d="M8 22L13 27 24 16" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-[15px] font-bold text-white" style={{ fontFamily: "var(--font-display), monospace" }}>AgentGard</span>
            </Link>
            <p className="text-[13px] text-[#444] leading-relaxed">
              Security for production AI agents.
            </p>
          </div>
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-10">
            {COLS.map((col) => (
              <div key={col.title}>
                <h4 className="label-mono mb-5 text-[#707070]" style={{ color: "#707070" }}>{col.title}</h4>
                <ul className="space-y-3">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-[13px] text-[#444] hover:text-white transition-colors">{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 pt-6 border-t border-[#ffffff06] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[12px] text-[#333]">&copy; 2026 AgentGard. Kufgroup LLC.</span>
          <div className="flex gap-6">
            <Link href="/terms" className="text-[12px] text-[#333] hover:text-white transition-colors">Terms</Link>
            <Link href="/privacy" className="text-[12px] text-[#333] hover:text-white transition-colors">Privacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
