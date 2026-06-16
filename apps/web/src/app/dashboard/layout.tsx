"use client";

import { useRef, useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton, useUser } from "@clerk/nextjs";
import { ApiStatusIndicator } from "@/components/ApiStatusIndicator";
import { ThemeProvider, useTheme } from "@/lib/theme";

// Nav items with Lucide-style icon paths (stroke-width 3)
const NAV: { href: string; label: string; icon: ReactNode; external?: boolean }[] = [
  {
    href: "/dashboard", label: "Overview",
    icon: <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></>,
  },
  {
    href: "/dashboard/scans", label: "Scans",
    icon: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>,
  },
  {
    href: "/dashboard/docs", label: "Docs",
    icon: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>,
  },
  {
    href: "/dashboard/billing", label: "Billing",
    icon: <><rect x="1" y="4" width="22" height="16" rx="2" /><line x1="1" y1="10" x2="23" y2="10" /></>,
  },
  {
    href: "/dashboard/settings", label: "Settings",
    icon: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>,
  },
  {
    href: "/dashboard/help", label: "Help",
    icon: <><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></>,
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/scans": "Scans",
  "/dashboard/docs": "Documentation",
  "/dashboard/billing": "Billing",
  "/dashboard/settings": "Settings",
  "/dashboard/help": "Help & Support",
};

function DashboardInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoaded } = useUser();
  const mainRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const handleScroll = () => setScrolled(el.scrollTop > 10);
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [isLoaded]);

  if (!isLoaded) return null;

  const pageTitle = PAGE_TITLES[pathname] ?? "Dashboard";
  const initial = (user?.firstName?.[0] ?? user?.primaryEmailAddress?.emailAddress?.[0] ?? "U").toUpperCase();
  const isDark = theme === "dark";

  return (
    <div className="flex" style={{ background: "var(--bg-base)", height: "100vh", overflow: "hidden", padding: "12px 0 12px 12px" }}>

      {/* ━━━ SIDEBAR ━━━ */}
      <aside style={{
        width: 240,
        background: isDark ? "rgba(45,43,43,0.75)" : "#F0EFEB",
        backdropFilter: isDark ? "blur(16px)" : "none",
        WebkitBackdropFilter: isDark ? "blur(16px)" : "none",
        border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #E2E2DF",
        borderRadius: 12,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        overflow: "hidden",
        height: "calc(100vh - 24px)",
        position: "sticky",
        top: 12,
        boxShadow: "var(--shadow-sidebar)",
      }}>
        {/* Logo */}
        <Link href="/dashboard" style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "20px 16px 16px",
          textDecoration: "none",
          borderBottom: isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid #EBEBEB",
        }}>
          <svg width="34" height="41" viewBox="0 0 32 38" xmlns="http://www.w3.org/2000/svg">
            <line x1="16" y1="2" x2="16" y2="0" stroke="#F6821F" strokeWidth="2" strokeLinecap="round" />
            <rect x="4" y="2" width="24" height="15" rx="5" fill="#F6821F" />
            <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
            <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#ffffff" />
            <path d="M16 37 C16 37 2 29 2 21 L2 15 L16 11 L30 15 L30 21 C30 29 16 37 16 37 Z" fill="#F6821F" />
            <path d="M8 22 L13 27 L24 16" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{
            fontSize: 17, fontWeight: 600,
            color: isDark ? "#F5F5F5" : "#111",
            fontFamily: "var(--font-display)",
            letterSpacing: "-0.3px",
          }}>AgentGard</span>
        </Link>

        {/* Workspace pill */}
        <div style={{ padding: "12px 12px 8px" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            background: isDark ? "rgba(255,255,255,0.05)" : "#F5F5F3",
            border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #E8E8E6",
            borderRadius: 8, padding: "8px 10px", cursor: "pointer",
          }}>
            <div style={{
              width: 24, height: 24, borderRadius: 6, background: "#F6821F",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "var(--text-label)", fontWeight: 600, color: "#fff", flexShrink: 0,
            }}>{initial}</div>
            <span style={{ flex: 1, fontSize: "var(--text-body-sm)", color: isDark ? "#888" : "#666" }}>Personal</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={isDark ? "#555" : "#BBB"} strokeWidth="3" strokeLinecap="round"><polyline points="6 9 12 15 18 9" /></svg>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2, padding: "4px 8px" }}>
          {NAV.map((item) => {
            const isActive = !item.external && (item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href));
            const linkProps = item.external ? { target: "_blank" as const, rel: "noopener noreferrer" } : {};
            return (
              <Link key={item.href} href={item.href} {...linkProps} style={{
                display: "flex", alignItems: "center", gap: 10,
                height: 40, padding: isActive ? "0 12px 0 10px" : "0 12px",
                borderRadius: 8,
                fontSize: "var(--text-body)",
                color: isActive
                  ? (isDark ? "#F5F5F5" : "#111")
                  : (isDark ? "#666" : "#888"),
                background: isActive
                  ? (isDark ? "rgba(255,255,255,0.07)" : "#F0F0EE")
                  : "transparent",
                borderLeft: isActive ? "2px solid #F6821F" : "2px solid transparent",
                transition: "all 150ms ease", textDecoration: "none",
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  {item.icon}
                </svg>
                {item.label}
                {item.external && (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ marginLeft: "auto", opacity: 0.7 }}>
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User — bottom */}
        <div style={{
          borderTop: isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid #EBEBEB",
          padding: "12px 14px", marginTop: "auto",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%", background: "#F6821F",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "var(--text-body-sm)", fontWeight: 600, color: "#fff", flexShrink: 0,
          }}>{initial}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: "var(--text-body-sm)", fontWeight: 500,
              color: isDark ? "#F5F5F5" : "#111",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? "User"}
            </div>
            <div style={{
              fontSize: "var(--text-label)",
              color: isDark ? "#555" : "#BBB",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {user?.primaryEmailAddress?.emailAddress ?? ""}
            </div>
          </div>
          <SignOutButton>
            <button title="Sign out" style={{
              background: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", border: "none", borderRadius: 6, cursor: "pointer", padding: 6,
              color: isDark ? "#555" : "#BBB",
              transition: "color 150ms", flexShrink: 0, marginLeft: "auto",
            }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </SignOutButton>
        </div>
      </aside>

      {/* ━━━ MAIN ━━━ */}
      <main ref={mainRef} style={{ flex: 1, overflow: "auto", position: "relative", marginLeft: 12, display: "flex", flexDirection: "column", background: "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(246,130,31,0.06) 0%, transparent 60%)" }}>

        {/* Sticky top bar — always visible, gains surface on scroll */}
        <div style={{
          position: "sticky", top: 0, zIndex: 40,
          height: 64, display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 40px",
          background: scrolled
            ? (isDark ? "rgba(26,25,25,0.92)" : "rgba(250,249,245,0.92)")
            : "transparent",
          backdropFilter: scrolled ? "blur(20px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(20px)" : "none",
          borderBottom: scrolled
            ? (isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.06)")
            : "1px solid transparent",
          boxShadow: scrolled ? "var(--shadow-nav)" : "none",
          transition: "background 200ms ease, border-bottom 200ms ease, box-shadow 200ms ease, backdrop-filter 200ms ease",
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontSize: "var(--text-label)", color: isDark ? "#555" : "#BBB", marginBottom: 2, fontFamily: "var(--font-mono)" }}>Pages / {pageTitle}</div>
            <h1 style={{ fontSize: scrolled ? "var(--text-section-title)" : "var(--text-page-title)", fontWeight: 600, color: isDark ? "#F5F5F5" : "#111", fontFamily: "var(--font-display)", transition: "font-size 200ms ease", margin: 0, lineHeight: 1.2 }}>{pageTitle}</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <a href="https://github.com/agentgard" target="_blank" rel="noopener noreferrer"
              style={{
                width: 36, height: 36, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                color: "#888", textDecoration: "none", transition: "all 150ms",
                background: isDark ? "rgba(255,255,255,0.04)" : "#F0F0EE",
                border: isDark ? "1px solid rgba(255,255,255,0.07)" : "1px solid #E8E8E6",
              }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3" strokeLinecap="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>
            </a>
            <button onClick={toggleTheme} title={theme === "dark" ? "Light mode" : "Dark mode"}
              style={{
                width: 36, height: 36, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                color: "#888", cursor: "pointer", transition: "all 150ms",
                background: isDark ? "rgba(255,255,255,0.04)" : "#F0F0EE",
                border: isDark ? "1px solid rgba(255,255,255,0.07)" : "1px solid #E8E8E6",
              }}>
              {theme === "dark" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
              )}
            </button>
            <div style={{ width: 1, height: 20, background: isDark ? "#2A2A2A" : "#E0E0DE", margin: "0 6px" }} />
            <ApiStatusIndicator />
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: "24px 40px 0", flex: 1 }}>{children}</div>

        {/* Footer */}
        <footer style={{
          height: 48, marginTop: 40, borderTop: "1px solid var(--border-card-glass)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 48px", fontSize: "var(--text-meta)", color: "#555555", flexShrink: 0,
        }}>
          <div style={{ display: "flex", gap: 16 }}>
            <a href="https://github.com/agentgard" target="_blank" rel="noopener noreferrer" style={{ color: "#555", textDecoration: "none" }}>Github</a>
            <a href="/privacy" style={{ color: "#555", textDecoration: "none" }}>Privacy Policy</a>
            <a href="/terms" style={{ color: "#555", textDecoration: "none" }}>Terms of Use</a>
            <a href="mailto:hello@agentgard.dev" style={{ color: "#555", textDecoration: "none" }}>Contact</a>
            <a href="https://status.agentgard.dev" target="_blank" rel="noopener noreferrer" style={{ color: "#555", textDecoration: "none" }}>Status</a>
          </div>
          <span>&copy; 2026 AgentGard. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <DashboardInner>{children}</DashboardInner>
    </ThemeProvider>
  );
}
