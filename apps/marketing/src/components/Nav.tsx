"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/mcp", label: "MCP" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Blog" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        padding: scrolled ? "12px 24px" : "0",
        transition: "padding 200ms ease",
      }}
    >
      <div
        data-testid={scrolled ? "nav-scrolled" : "nav-top"}
        style={{
          maxWidth: scrolled ? "860px" : "100%",
          margin: "0 auto",
          background: scrolled ? "rgba(17,17,17,0.95)" : "transparent",
          backdropFilter: scrolled ? "blur(12px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(12px)" : "none",
          borderRadius: scrolled ? "12px" : "0",
          border: scrolled ? "1px solid rgba(255,255,255,0.08)" : "1px solid transparent",
          padding: scrolled ? "0 24px" : "0 48px",
          height: "64px",
          display: "flex",
          alignItems: "center",
          transition: "all 200ms ease",
        }}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <svg width="22" height="26" viewBox="0 0 32 38" fill="none" className="transition-transform group-hover:scale-105">
            <line x1="16" y1="2" x2="16" y2="0" stroke="#F6821F" strokeWidth="2" strokeLinecap="round"/>
            <rect x="4" y="2" width="24" height="15" rx="5" fill="#F6821F"/>
            <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#fff"/>
            <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#fff"/>
            <path d="M16 37C16 37 2 29 2 21L2 15 16 11 30 15 30 21C30 29 16 37 16 37Z" fill="#F6821F"/>
            <path d="M8 22L13 27 24 16" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="text-[16px] font-bold text-white tracking-tight" style={{ fontFamily: "var(--font-display), monospace" }}>AgentGard</span>
        </Link>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Desktop links */}
        <div className="hidden lg:flex items-center gap-8">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-[12px] text-[#707070] hover:text-white uppercase tracking-[0.1em] font-medium" style={{ fontFamily: "var(--font-display), monospace", transition: "color 150ms ease" }}>
              {l.label}
            </Link>
          ))}
          <Link href="/sign-in" className="text-[12px] text-[#707070] hover:text-white uppercase tracking-[0.1em] font-medium" style={{ fontFamily: "var(--font-display), monospace", transition: "color 150ms ease" }}>
            Log in
          </Link>
          <Link href="/sign-up" className="text-[11px] font-bold text-white uppercase tracking-[0.1em] border border-[#F6821F] hover:bg-[#F6821F] px-5 py-2" style={{ fontFamily: "var(--font-display), monospace", transition: "background 150ms ease, border-color 150ms ease" }}>
            Get Started
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button onClick={() => setOpen(!open)} className="lg:hidden p-2" aria-label="Menu">
          <span className={`block w-5 h-0.5 bg-white transition-all ${open ? "rotate-45 translate-y-2" : ""}`} />
          <span className={`block w-5 h-0.5 bg-white mt-1.5 transition-all ${open ? "opacity-0" : ""}`} />
          <span className={`block w-5 h-0.5 bg-white mt-1.5 transition-all ${open ? "-rotate-45 -translate-y-2" : ""}`} />
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden mt-2 mx-6 rounded-xl px-6 py-5 space-y-3" style={{ background: "rgba(17,17,17,0.95)", border: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(12px)" }}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block text-[12px] text-[#707070] uppercase tracking-[0.1em] py-2">{l.label}</Link>
          ))}
          <div className="pt-3 flex gap-5 items-center" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
            <Link href="/sign-in" className="text-[12px] text-[#707070] uppercase tracking-[0.1em]">Log in</Link>
            <Link href="/sign-up" className="text-[11px] font-bold text-white uppercase tracking-[0.1em] border border-[#F6821F] px-5 py-2">Get Started</Link>
          </div>
        </div>
      )}
    </div>
  );
}
