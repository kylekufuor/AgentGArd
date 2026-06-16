import Link from "next/link";

// ── Support contact details — swap these in one place ──
const SUPPORT_EMAIL = "hello@agentgard.dev";
const SUPPORT_PHONE_DISPLAY = "+1 (539) 444-6517";
const SUPPORT_PHONE_TEL = "+15394446517";
const SUPPORT_HOURS = "Mon–Fri, 9am–6pm ET";
const STATUS_URL = "https://status.agentgard.dev";

const COMMON_ISSUES: { title: string; desc: string; href: string; external?: boolean }[] = [
  { title: "Set up your API key", desc: "Create a key and make your first scan request.", href: "/dashboard/docs" },
  { title: "Rate limits and quotas", desc: "Per-plan request limits and what happens at your scan cap.", href: "/dashboard/docs" },
  { title: "Why was an input flagged?", desc: "How verdicts, threat types, and detection layers work.", href: "/dashboard/docs" },
  { title: "Billing and plans", desc: "Change plan, manage payment, and review invoices.", href: "/dashboard/billing" },
  { title: "Read your scan history", desc: "Filter scans and inspect a single result in detail.", href: "/dashboard/scans" },
];

const cardStyle: React.CSSProperties = {
  background: "var(--bg-card-glass)",
  border: "1px solid var(--border-card-glass)",
  borderRadius: 12,
  padding: 20,
};

const labelStyle: React.CSSProperties = {
  fontSize: "var(--text-label)",
  color: "var(--text-label-dim)",
  textTransform: "uppercase",
  letterSpacing: "0.1em",
  marginBottom: 12,
};

export default function HelpPage() {
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", paddingBottom: 40 }}>
      <p style={{ fontSize: "var(--text-body)", color: "var(--text-secondary)", marginTop: 0, marginBottom: 24, maxWidth: 620, lineHeight: 1.6 }}>
        Running into an issue? Check the common questions below, or reach a human directly by email or phone. We usually reply within one business day.
      </p>

      {/* ── Contact ── */}
      <div style={{ ...labelStyle }}>Contact us</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 32 }}>
        {/* Email */}
        <a href={`mailto:${SUPPORT_EMAIL}`} style={{ ...cardStyle, textDecoration: "none", display: "block" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 5L2 7" />
              </svg>
            </div>
            <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)" }}>Email us</div>
          </div>
          <div style={{ fontSize: "var(--text-body-sm)", color: "#F6821F", fontFamily: "var(--font-mono), monospace", marginBottom: 4 }}>{SUPPORT_EMAIL}</div>
          <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)" }}>Best for non-urgent questions and bug reports.</div>
        </a>

        {/* Phone */}
        <a href={`tel:${SUPPORT_PHONE_TEL}`} style={{ ...cardStyle, textDecoration: "none", display: "block" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)" }}>Call us</div>
          </div>
          <div style={{ fontSize: "var(--text-body-sm)", color: "#16A34A", fontFamily: "var(--font-mono), monospace", marginBottom: 4 }}>{SUPPORT_PHONE_DISPLAY}</div>
          <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)" }}>{SUPPORT_HOURS} · best for urgent issues.</div>
        </a>
      </div>

      {/* ── Common issues ── */}
      <div style={{ ...labelStyle }}>Common questions</div>
      <div style={{ ...cardStyle, padding: "4px 20px", marginBottom: 32 }}>
        {COMMON_ISSUES.map((item, i) => (
          <Link key={item.href + item.title} href={item.href} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
            padding: "16px 0", textDecoration: "none",
            borderBottom: i < COMMON_ISSUES.length - 1 ? "1px solid var(--border-divider)" : "none",
          }}>
            <div>
              <div style={{ fontSize: "var(--text-body)", fontWeight: 500, color: "var(--text-heading)", marginBottom: 2 }}>{item.title}</div>
              <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)" }}>{item.desc}</div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-label-faint)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </Link>
        ))}
      </div>

      {/* ── Status ── */}
      <div style={{ ...labelStyle }}>Before you reach out</div>
      <a href={STATUS_URL} target="_blank" rel="noopener noreferrer" style={{
        ...cardStyle, textDecoration: "none",
        display: "flex", alignItems: "center", gap: 14,
      }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#16A34A" }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)", marginBottom: 2 }}>Check system status</div>
          <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)" }}>See if there is an ongoing incident before contacting us.</div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-label-faint)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      </a>
    </div>
  );
}
