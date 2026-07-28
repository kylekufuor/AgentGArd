"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GardMark, Icon } from "@/components/Icon";

const LINKS = [
  { href: "/mcp", label: "MCP" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Blog" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="fixed inset-x-0 top-0 z-50"
      style={{
        background: scrolled ? "rgba(15,14,12,0.86)" : "transparent",
        backdropFilter: scrolled ? "saturate(140%) blur(10px)" : "none",
        WebkitBackdropFilter: scrolled ? "saturate(140%) blur(10px)" : "none",
        borderBottom: `1px solid ${scrolled ? "var(--line)" : "transparent"}`,
        transition:
          "background-color var(--dur-base) var(--ease-standard), border-color var(--dur-base) var(--ease-standard)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-10 px-6 lg:px-10">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5"
          aria-label="AgentGard home"
        >
          <GardMark size={20} />
          <span
            className="text-[15px] font-semibold tracking-[-0.02em] text-fg"
            style={{ transition: "color var(--dur-fast) var(--ease-standard)" }}
          >
            AgentGard
          </span>
        </Link>

        <nav className="hidden flex-1 items-center gap-7 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              data-active={pathname.startsWith(l.href)}
              className="navlink text-[14px] font-medium tracking-[-0.006em]"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-5 lg:flex">
          <Link href="/sign-in" className="navlink text-[14px] font-medium">
            Log in
          </Link>
          <Link href="/sign-up" className="btn btn--primary btn--sm text-[13px]">
            Get an API key
          </Link>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="ml-auto rounded-sm p-2 text-fg-2 lg:hidden"
          style={{ transition: "color var(--dur-fast) var(--ease-standard)" }}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          <Icon name={open ? "close" : "menu"} size={20} />
        </button>
      </div>

      {open && (
        <div
          className="border-t px-6 pb-6 pt-4 lg:hidden"
          style={{
            background: "var(--ink-850)",
            borderTopColor: "var(--line)",
          }}
        >
          <nav className="flex flex-col">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="navlink border-b py-3 text-[15px] font-medium"
                style={{ borderBottomColor: "var(--line)" }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-5 flex items-center gap-4">
            <Link
              href="/sign-in"
              onClick={() => setOpen(false)}
              className="btn btn--ghost btn--sm flex-1"
            >
              Log in
            </Link>
            <Link
              href="/sign-up"
              onClick={() => setOpen(false)}
              className="btn btn--primary btn--sm flex-1"
            >
              Get an API key
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
