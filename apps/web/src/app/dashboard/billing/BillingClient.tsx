"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const MONO = "var(--font-mono), monospace";

type Invoice = { date: string; description: string; amount: string; status: string; pdfUrl: string | null };
type PaymentMethod = { brand: string; last4: string; expMonth: number; expYear: number } | null;
type Tab = "plan" | "invoices" | "payment";

type Props = {
  plan: string;
  scansUsed: number;
  scansLimit: number;
  periodEnd: string;
  hasStripeCustomer: boolean;
  payAsYouGo: boolean;
  invoices: Invoice[];
  paymentMethod: PaymentMethod;
  nextChargeAmount: number | null;
  success: boolean;
  canceled: boolean;
  initialTab: Tab;
};

const OVERAGE_RATES: Record<string, number> = { FREE: 0, STARTER: 0.002, PRO: 0.001, SCALE: 0.0005, ENTERPRISE: 0 };
const PLAN_PRICES: Record<string, number> = { FREE: 0, STARTER: 10, PRO: 29, SCALE: 89, ENTERPRISE: 0 };
const PLAN_ORDER = ["FREE", "STARTER", "PRO", "SCALE", "ENTERPRISE"];
const NEXT_PLAN: Record<string, string> = { FREE: "Starter", STARTER: "Pro", PRO: "Scale" };

const PLANS = [
  { tier: "FREE", name: "Free", monthlyPrice: "$0", yearlyPrice: "$0", yearlyTotal: "", period: "", scans: "1,000", overage: "None", keys: "2", webhooks: false, payg: false },
  { tier: "STARTER", name: "Starter", monthlyPrice: "$17", yearlyPrice: "$10", yearlyTotal: "$120", period: "/mo", scans: "10,000", overage: "$0.002", keys: "5", webhooks: true, payg: true },
  { tier: "PRO", name: "Pro", monthlyPrice: "$39", yearlyPrice: "$29", yearlyTotal: "$348", period: "/mo", scans: "50,000", overage: "$0.001", keys: "Unlimited", webhooks: true, payg: true },
  { tier: "SCALE", name: "Scale", monthlyPrice: "$129", yearlyPrice: "$89", yearlyTotal: "$1,068", period: "/mo", scans: "200,000", overage: "$0.0005", keys: "Unlimited", webhooks: true, payg: true },
];

function resetLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Check / Cross icons ───
function Check() {
  return (
    <div style={{ width: 16, height: 16, borderRadius: "50%", background: "rgba(22,163,74,0.15)", border: "1px solid rgba(22,163,74,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
    </div>
  );
}
function Cross() {
  return (
    <div style={{ width: 16, height: 16, borderRadius: "50%", background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="3.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
    </div>
  );
}

export function BillingClient({
  plan, scansUsed, scansLimit, periodEnd, hasStripeCustomer,
  payAsYouGo: initialPayg, invoices, paymentMethod, nextChargeAmount,
  success, canceled, initialTab,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [showBanner, setShowBanner] = useState(success || canceled);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [payg, setPayg] = useState(initialPayg);
  const [paygLoading, setPaygLoading] = useState(false);
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");

  const usagePercent = scansLimit > 0 ? Math.min((scansUsed / scansLimit) * 100, 100) : 0;
  const remaining = Math.max(0, scansLimit - scansUsed);
  const inOverage = scansUsed > scansLimit;
  const overageCount = Math.max(0, scansUsed - scansLimit);
  const overageCost = overageCount * (OVERAGE_RATES[plan] ?? 0);
  const isNearLimit = usagePercent >= 80;
  const currentIdx = PLAN_ORDER.indexOf(plan);
  const planDisplayName = plan === "FREE" ? "Free" : plan.charAt(0) + plan.slice(1).toLowerCase();
  const resetDate = resetLabel(periodEnd);

  useEffect(() => {
    if (showBanner) { const t = setTimeout(() => setShowBanner(false), 6000); return () => clearTimeout(t); }
  }, [showBanner]);

  function switchTab(t: Tab) {
    setTab(t);
    const p = new URLSearchParams(searchParams.toString());
    p.set("tab", t);
    router.push(`/dashboard/billing?${p}`, { scroll: false });
  }

  async function handleUpgrade(tier: string) {
    setUpgrading(tier);
    const res = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: tier }) });
    if (res.ok) { const { url } = await res.json(); window.location.href = url; }
    setUpgrading(null);
  }

  async function handlePortal() {
    setPortalLoading(true);
    const res = await fetch("/api/billing/portal", { method: "POST" });
    if (res.ok) { const { url } = await res.json(); window.location.href = url; }
    setPortalLoading(false);
  }

  async function togglePayg() {
    if (plan === "FREE") return;
    setPaygLoading(true);
    const res = await fetch("/api/user/pay-as-you-go", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payAsYouGo: !payg }) });
    if (res.ok) { const { data } = await res.json(); setPayg(data.payAsYouGo); }
    setPaygLoading(false);
  }

  // ─── Card expiry check ───
  const now = new Date();
  const cardExpiring = paymentMethod
    ? paymentMethod.expYear === now.getFullYear() && paymentMethod.expMonth <= now.getMonth() + 2
    : false;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>

      {/* ── Tabs ── */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border-card-glass)", marginBottom: 24 }}>
        {(["plan", "invoices", "payment"] as const).map((t) => (
          <button key={t} onClick={() => switchTab(t)} style={{
            height: 44, padding: "0 20px", fontSize: "var(--text-body)",
            color: tab === t ? "var(--tab-active-color)" : "var(--tab-inactive-color)",
            borderTop: "none", borderLeft: "none", borderRight: "none",
            borderBottom: tab === t ? "2px solid #F6821F" : "2px solid transparent",
            background: "none",
            cursor: "pointer", transition: "all 150ms", textTransform: "capitalize",
          }}>{t}</button>
        ))}
      </div>

      {/* ── Success / Cancel banner ── */}
      {showBanner && (
        <div style={{
          padding: "12px 16px", marginBottom: 20, borderRadius: 8, fontSize: "var(--text-body-sm)", fontWeight: 500,
          display: "flex", justifyContent: "space-between", alignItems: "center",
          ...(success
            ? { background: "rgba(22,163,74,0.08)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }
            : { background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: "var(--text-label-dim)" }),
        }}>
          <span>{success ? `You're now on ${planDisplayName}. Your scan limit has been updated.` : "Checkout canceled. Your plan was not changed."}</span>
          <button onClick={() => { setShowBanner(false); router.replace("/dashboard/billing?tab=plan", { scroll: false }); }} style={{ background: "none", border: "none", fontSize: 16, cursor: "pointer", color: "var(--text-label-dim)" }}>&times;</button>
        </div>
      )}

      {/* ════════════════════ PLAN TAB ════════════════════ */}
      {tab === "plan" && (
        <>
          {/* Overage warning */}
          {inOverage && (
            <div style={{
              background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)",
              borderRadius: 8, padding: "10px 14px", marginBottom: 16,
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                <span style={{ fontSize: "var(--text-meta)", color: "#F59E0B", fontWeight: 500 }}>You&apos;re in overage &middot; {overageCount.toLocaleString()} scans over limit</span>
              </div>
              <span style={{ fontSize: "var(--text-meta)", color: "#F59E0B", fontFamily: MONO, fontWeight: 600 }}>+${overageCost.toFixed(2)} this month</span>
            </div>
          )}

          {/* ── PlanHeroCard ── */}
          <div style={{
            borderRadius: 12, padding: "32px 36px", position: "relative", overflow: "hidden", marginBottom: 24,
            background: "var(--bg-card-glass)", boxShadow: "var(--shadow-hero)",
            border: plan === "FREE" ? "1px solid rgba(246,130,31,0.2)" : inOverage ? "1px solid rgba(246,130,31,0.35)" : isNearLimit ? "1px solid rgba(246,130,31,0.35)" : "1px solid var(--border-card-glass)",
          }}>
            <div style={{ position: "absolute", top: -60, right: -60, width: 280, height: 280, background: "radial-gradient(circle, rgba(246,130,31,0.1) 0%, transparent 70%)", pointerEvents: "none" }} />

            {/* Top row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, position: "relative" }}>
              <div>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Current Plan</div>
                <div style={{ fontSize: "var(--text-hero)", fontWeight: 600, color: plan === "FREE" ? "var(--text-heading)" : "#F6821F", lineHeight: 1, fontFamily: "var(--font-display)" }}>{planDisplayName}</div>
                {plan !== "FREE" && (
                  <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginTop: 4 }}>${PLAN_PRICES[plan]}/mo &middot; ${OVERAGE_RATES[plan]} per scan over {scansLimit.toLocaleString()}</div>
                )}
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                {inOverage && NEXT_PLAN[plan] && (
                  <button onClick={() => handleUpgrade(PLAN_ORDER[currentIdx + 1])} style={{
                    fontSize: "var(--text-body-sm)", color: "#F6821F", textDecoration: "none",
                    border: "1px solid rgba(246,130,31,0.3)", padding: "8px 18px",
                    borderRadius: 8, background: "rgba(246,130,31,0.08)", cursor: "pointer",
                  }}>Upgrade to {NEXT_PLAN[plan]} &rarr;</button>
                )}
                {plan === "FREE" && (
                  <button onClick={() => handleUpgrade("STARTER")} style={{
                    fontSize: "var(--text-body-sm)", color: "#F6821F", textDecoration: "none",
                    border: "1px solid rgba(246,130,31,0.3)", padding: "8px 18px",
                    borderRadius: 8, background: "rgba(246,130,31,0.08)", cursor: "pointer",
                  }}>Upgrade &rarr;</button>
                )}
                <button onClick={hasStripeCustomer ? handlePortal : undefined} style={{
                  fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", background: "var(--bg-hover-glass)",
                  border: "1px solid var(--border-strong-glass)", padding: "8px 18px",
                  borderRadius: 8, cursor: "pointer",
                }}>{portalLoading ? "Loading..." : "Manage Plan"}</button>
              </div>
            </div>

            {/* Usage */}
            <div style={{ display: "flex", alignItems: "center", marginBottom: 20, position: "relative" }}>
              <div>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>API Usage</div>
                <div style={{ fontSize: "var(--text-body)", color: "var(--text-secondary)" }}>Monthly plan &middot; resets {resetDate}</div>
              </div>
              <div style={{ flex: 1 }} />
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Scans Used</div>
                <div style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-heading)", fontFamily: "var(--font-display)" }}>
                  {scansUsed.toLocaleString()} <span style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", fontWeight: 400 }}>/ {scansLimit.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Bar */}
            <div style={{ width: "100%", height: 10, background: "var(--usage-bar-track)", borderRadius: 5, marginBottom: 10, overflow: "hidden", position: "relative" }}>
              <div style={{
                width: `${Math.min(usagePercent, 100)}%`, height: "100%", borderRadius: 5,
                background: inOverage ? "linear-gradient(90deg, #F6821F 94%, #DC2626)" : isNearLimit ? "linear-gradient(90deg, #F6821F, #F59E0B)" : "#F6821F",
                minWidth: scansUsed > 0 ? 4 : 0,
              }} />
            </div>

            {/* Bottom row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
              <div style={{ fontSize: "var(--text-meta)", color: inOverage ? "#DC2626" : isNearLimit ? "#F59E0B" : "var(--text-label-dim)" }}>
                {inOverage
                  ? <>{overageCount.toLocaleString()} scans over limit &middot; estimated bill: <strong>${PLAN_PRICES[plan]} + ${overageCost.toFixed(2)} = ${(PLAN_PRICES[plan] + overageCost).toFixed(2)}</strong></>
                  : plan === "FREE" && isNearLimit
                    ? <>{remaining.toLocaleString()} scans remaining &middot; <span style={{ color: "var(--text-label-dim)" }}>Hard stop at {scansLimit.toLocaleString()} &mdash; upgrade to continue</span></>
                    : <>{remaining.toLocaleString()} scans remaining this month</>
                }
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: "var(--text-meta)", color: "var(--text-secondary)" }}>Pay as you go</span>
                <button onClick={togglePayg} disabled={plan === "FREE" || paygLoading} style={{
                  width: 36, height: 20, borderRadius: 10, padding: 2,
                  background: plan === "FREE" ? "var(--toggle-off-bg)" : payg ? "#16A34A" : "var(--toggle-off-bg)",
                  border: "none", cursor: plan === "FREE" ? "not-allowed" : "pointer",
                  display: "inline-flex", alignItems: "center", transition: "background 200ms",
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: "50%", background: "white",
                    transform: payg && plan !== "FREE" ? "translateX(16px)" : "translateX(0)",
                    transition: "transform 200ms",
                    opacity: plan === "FREE" ? 0.4 : 1,
                  }} />
                </button>
                <span style={{ fontSize: "var(--text-label)", color: plan === "FREE" ? "var(--text-ghost)" : payg ? "#16A34A" : "var(--text-label-dim)" }}>
                  {plan === "FREE" ? "Upgrade required" : payg ? "On — overages auto-charged" : "Off — hard stop at limit"}
                </span>
              </div>
            </div>
          </div>

          {/* ── Billing cycle toggle ── */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 20 }}>
            <span style={{ fontSize: "var(--text-body-sm)", fontWeight: billing === "monthly" ? 600 : 400, color: billing === "monthly" ? "var(--text-heading)" : "var(--text-secondary)", cursor: "pointer" }} onClick={() => setBilling("monthly")}>Monthly</span>
            <button onClick={() => setBilling(billing === "monthly" ? "yearly" : "monthly")} style={{
              width: 44, height: 24, borderRadius: 12, padding: 2, border: "none",
              background: billing === "yearly" ? "#F6821F" : "var(--toggle-off-bg)",
              cursor: "pointer", display: "inline-flex", alignItems: "center",
              transition: "background 200ms",
            }}>
              <div style={{
                width: 20, height: 20, borderRadius: "50%", background: "white",
                transform: billing === "yearly" ? "translateX(20px)" : "translateX(0)",
                transition: "transform 200ms",
                boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
              }} />
            </button>
            <span style={{ fontSize: "var(--text-body-sm)", fontWeight: billing === "yearly" ? 600 : 400, color: billing === "yearly" ? "var(--text-heading)" : "var(--text-secondary)", cursor: "pointer" }} onClick={() => setBilling("yearly")}>Yearly</span>
            {billing === "yearly" && (
              <span style={{ fontSize: "var(--text-badge)", fontWeight: 600, color: "#16A34A", background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", padding: "2px 10px", borderRadius: 20 }}>Save up to 41%</span>
            )}
          </div>

          {/* ── Plan Comparison Cards ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
            {PLANS.map((p) => {
              const isCurrent = p.tier === plan;
              const isUpgrade = PLAN_ORDER.indexOf(p.tier) > currentIdx;
              return (
                <div key={p.tier}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-4px)";
                    e.currentTarget.style.boxShadow = "var(--shadow-hero)";
                    e.currentTarget.style.borderColor = isCurrent ? "#F6821F" : "rgba(246,130,31,0.25)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "var(--shadow-card)";
                    e.currentTarget.style.borderColor = isCurrent ? "#F6821F" : "var(--border-card-glass)";
                  }}
                  style={{
                  borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden", boxShadow: "var(--shadow-card)",
                  background: isCurrent ? "var(--bg-card-glass-strong)" : "var(--bg-card-glass-weak)",
                  border: isCurrent ? "2px solid #F6821F" : "1px solid var(--border-card-glass)",
                  transition: "transform 200ms ease, box-shadow 200ms ease, border-color 200ms ease",
                  cursor: "default",
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                    <div style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-heading)", fontFamily: "var(--font-display)" }}>{p.name}</div>
                    {isCurrent && <span style={{ fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.05em", background: "rgba(246,130,31,0.15)", color: "#F6821F", border: "1px solid rgba(246,130,31,0.3)" }}>Current</span>}
                  </div>
                  <div style={{ fontSize: "var(--text-price)", fontWeight: 600, color: p.tier === "FREE" ? "var(--text-heading)" : "#F6821F", fontFamily: "var(--font-display)", lineHeight: 1 }}>
                    {billing === "yearly" && p.tier !== "FREE" ? p.yearlyPrice : p.monthlyPrice}
                    {p.period && <span style={{ fontSize: 16, fontWeight: 400, color: "var(--text-label-dim)" }}>{billing === "yearly" ? "/mo" : "/mo"}</span>}
                  </div>
                  <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)", marginTop: 4, marginBottom: 16 }}>
                    {p.tier === "FREE" ? "forever free" : billing === "yearly" ? `Billed ${p.yearlyTotal}/yr` : `${p.overage} per scan over ${p.scans.replaceAll(",000", "k")}`}
                  </div>
                  <div style={{ height: 1, background: "var(--divider-line)", marginBottom: 16 }} />
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Includes</div>

                  {/* Features */}
                  {[
                    { label: `${p.scans} scans/mo`, has: true, highlight: false },
                    { label: "7 threat types", has: true, highlight: false },
                    { label: `${p.keys} API keys`, has: true, highlight: false },
                    { label: p.tier === "FREE" ? "Overage" : `${p.overage} overage`, has: p.tier !== "FREE", highlight: p.tier !== "FREE" },
                    { label: "Webhooks", has: p.webhooks, highlight: p.webhooks },
                    { label: "Pay as you go", has: p.payg, highlight: false },
                  ].map((f, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "var(--text-body-sm)", color: f.has ? (f.highlight ? "var(--text-heading)" : "var(--text-secondary)") : "var(--text-label-faint)", padding: "6px 0", borderBottom: i < 5 ? "1px solid var(--border-divider)" : "none" }}>
                      {f.has ? <Check /> : <Cross />}
                      <span>{f.label}</span>
                    </div>
                  ))}

                  <div style={{ marginTop: 16 }}>
                    {isCurrent ? (
                      <button style={{ width: "100%", padding: 10, borderRadius: 8, fontSize: "var(--text-body-sm)", fontWeight: 600, background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", color: "var(--text-label-dim)", cursor: "default" }}>Current Plan</button>
                    ) : isUpgrade ? (
                      <button onClick={() => handleUpgrade(p.tier)} disabled={upgrading === p.tier} style={{
                        width: "100%", padding: 10, borderRadius: 8, fontSize: "var(--text-body-sm)", fontWeight: 600, cursor: "pointer", border: "none",
                        background: "rgba(246,130,31,0.08)", color: "#F6821F",
                        ...(p.tier === "PRO" ? { background: "#F6821F", color: "white" } : {}),
                      }}>{upgrading === p.tier ? "Loading..." : `Upgrade — ${billing === "yearly" && p.tier !== "FREE" ? p.yearlyPrice : p.monthlyPrice}${p.period ? "/mo" : ""} →`}</button>
                    ) : (
                      <button onClick={handlePortal} style={{ width: "100%", padding: 10, borderRadius: 8, fontSize: "var(--text-body-sm)", background: "var(--btn-ghost-bg)", border: "1px solid var(--border-strong-glass)", color: "var(--text-secondary)", cursor: "pointer" }}>Downgrade</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Enterprise strip */}
          <div style={{
            background: "var(--bg-card-glass-dim)", border: "1px solid var(--border-card-glass)",
            borderRadius: 10, padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div>
              <span style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)", marginRight: 12 }}>Enterprise</span>
              <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)" }}>Custom volume &middot; SLA &middot; dedicated support &middot; MSA &middot; SSO</span>
            </div>
            <a href="mailto:enterprise@agentgard.dev" style={{
              fontSize: "var(--text-body-sm)", color: "#F6821F", textDecoration: "none",
              border: "1px solid rgba(246,130,31,0.25)", padding: "8px 16px",
              borderRadius: 8, background: "rgba(246,130,31,0.06)", whiteSpace: "nowrap",
            }}>Contact us &rarr;</a>
          </div>
        </>
      )}

      {/* ════════════════════ INVOICES TAB ════════════════════ */}
      {tab === "invoices" && (
        <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, overflow: "hidden", boxShadow: "var(--shadow-card)" }}>
          {invoices.length === 0 ? (
            <div style={{ padding: "48px 24px", textAlign: "center" }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" style={{ margin: "0 auto 12px", display: "block" }}><rect x="1" y="4" width="22" height="16" rx="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>
              <div style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", marginBottom: 6 }}>No invoices yet</div>
              <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", marginBottom: 16 }}>Upgrade to a paid plan to see your billing history here</div>
              <button onClick={() => switchTab("plan")} style={{ fontSize: "var(--text-body-sm)", color: "#F6821F", border: "1px solid rgba(246,130,31,0.3)", padding: "8px 18px", borderRadius: 8, background: "rgba(246,130,31,0.08)", cursor: "pointer" }}>View plans &rarr;</button>
            </div>
          ) : (
            <>
              <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--border-card-glass)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)" }}>Invoice History</div>
                <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Managed via Stripe &middot; <button onClick={handlePortal} style={{ color: "#F6821F", background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.25)", borderRadius: 6, padding: "4px 12px", cursor: "pointer", fontSize: "var(--text-meta)" }}>Open billing portal &rarr;</button></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 100px 90px 80px", gap: 16, padding: "10px 16px", borderBottom: "1px solid var(--border-strong-glass)" }}>
                {["Date", "Description", "Amount", "Status", "PDF"].map((h) => (
                  <div key={h} style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 500 }}>{h}</div>
                ))}
              </div>
              <div style={{ padding: "0 4px" }}>
                {invoices.map((inv, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "140px 1fr 100px 90px 80px", gap: 16, alignItems: "center", padding: "13px 16px", borderBottom: i < invoices.length - 1 ? "1px solid var(--border-divider)" : "none", cursor: "pointer", transition: "background 150ms" }} onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-subtle-glass)"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
                    <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", fontFamily: MONO }}>{inv.date}</div>
                    <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-heading)" }}>{inv.description}</div>
                    <div style={{ fontSize: "var(--text-body)", color: "var(--text-heading)", fontFamily: MONO, fontWeight: 500 }}>{inv.amount}</div>
                    <div><span style={{ fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", ...(inv.status === "paid" ? { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" } : inv.status === "open" ? { background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)", color: "#F59E0B" } : { color: "var(--text-label-dim)" }) }}>{inv.status === "paid" ? "Paid" : inv.status === "open" ? "Due" : "Void"}</span></div>
                    <div>{inv.pdfUrl && <a href={inv.pdfUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--text-label)", color: "var(--text-label-dim)", textDecoration: "none", background: "var(--btn-secondary-bg)", border: "1px solid var(--border-card-glass)", padding: "4px 10px", borderRadius: 6 }}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>PDF</a>}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding: "12px 20px", borderTop: "1px solid var(--border-divider)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>Showing last {invoices.length} invoices</span>
                <button onClick={handlePortal} style={{ fontSize: "var(--text-meta)", color: "#F6821F", background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.25)", borderRadius: 6, padding: "4px 12px", cursor: "pointer" }}>View all in Stripe portal &rarr;</button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ════════════════════ PAYMENT TAB ════════════════════ */}
      {tab === "payment" && (
        <div style={{
          background: "var(--bg-card-glass)",
          border: cardExpiring ? "1px solid rgba(245,158,11,0.2)" : "1px solid var(--border-card-glass)",
          borderRadius: 12, overflow: "hidden", boxShadow: "var(--shadow-card)",
        }}>
          {!paymentMethod ? (
            <div style={{ padding: "48px 24px", textAlign: "center" }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" style={{ margin: "0 auto 12px", display: "block" }}><rect x="1" y="4" width="22" height="16" rx="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>
              <div style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", marginBottom: 6 }}>No payment method on file</div>
              <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", marginBottom: 16 }}>Add a card when you upgrade to a paid plan</div>
              <button onClick={() => handleUpgrade("STARTER")} style={{ fontSize: "var(--text-body-sm)", color: "#F6821F", border: "1px solid rgba(246,130,31,0.3)", padding: "8px 18px", borderRadius: 8, background: "rgba(246,130,31,0.08)", cursor: "pointer" }}>Upgrade to Starter &mdash; $10/mo &rarr;</button>
            </div>
          ) : (
            <div style={{ padding: "20px 24px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: cardExpiring ? 12 : 16 }}>
                <div style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)" }}>Payment Method</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {cardExpiring ? (
                    <button onClick={handlePortal} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-meta)", padding: "7px 14px", borderRadius: 8, background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.3)", color: "#F6821F", fontWeight: 500, cursor: "pointer" }}>Update card &rarr;</button>
                  ) : (
                    <>
                      <button onClick={handlePortal} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-meta)", padding: "7px 14px", borderRadius: 8, background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: "var(--text-secondary)", cursor: "pointer" }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                        Update
                      </button>
                      <button onClick={handlePortal} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-meta)", padding: "7px 14px", borderRadius: 8, background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626", cursor: "pointer" }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Expiry warning */}
              {cardExpiring && (
                <div style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.18)", borderRadius: 8, padding: "10px 14px", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                  <span style={{ fontSize: "var(--text-meta)", color: "#F59E0B", fontWeight: 500 }}>Your card expires soon &mdash; update to avoid service interruption</span>
                </div>
              )}

              {/* Card display */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 18px", background: "var(--bg-subtle-glass)", borderRadius: 10, border: cardExpiring ? "1px solid rgba(245,158,11,0.15)" : "1px solid var(--border-card-glass)" }}>
                {/* Brand icon */}
                {paymentMethod.brand === "visa" ? (
                  <div style={{ width: 38, height: 24, borderRadius: 4, background: "#1A1F71", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 600, color: "#F6821F", letterSpacing: "0.05em", flexShrink: 0 }}>VISA</div>
                ) : paymentMethod.brand === "mastercard" ? (
                  <div style={{ position: "relative", width: 38, height: 24, flexShrink: 0 }}>
                    <div style={{ position: "absolute", left: 0, width: 22, height: 22, borderRadius: "50%", background: "#EB001B", opacity: 0.9 }} />
                    <div style={{ position: "absolute", right: 0, width: 22, height: 22, borderRadius: "50%", background: "#F79E1B", opacity: 0.9 }} />
                  </div>
                ) : paymentMethod.brand === "amex" ? (
                  <div style={{ width: 38, height: 24, borderRadius: 4, background: "#006FCF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 600, color: "#fff", letterSpacing: "0.05em", flexShrink: 0 }}>AMEX</div>
                ) : (
                  <div style={{ width: 38, height: 24, borderRadius: 4, background: "var(--toggle-off-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 600, color: "var(--text-secondary)", flexShrink: 0 }}>{paymentMethod.brand.toUpperCase().slice(0, 4)}</div>
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "var(--text-body)", color: "var(--text-heading)", fontFamily: MONO, letterSpacing: "0.1em" }}>&bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; {paymentMethod.last4}</div>
                  <div style={{ fontSize: "var(--text-label)", color: cardExpiring ? "#F59E0B" : "var(--text-label-dim)", marginTop: 3 }}>
                    Expires {String(paymentMethod.expMonth).padStart(2, "0")}/{String(paymentMethod.expYear).slice(-2)}
                    {cardExpiring && " · Expires soon"}
                  </div>
                </div>
                {nextChargeAmount !== null && (
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)", marginBottom: 2 }}>Next charge</div>
                    <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-heading)", fontWeight: 500 }}>${nextChargeAmount.toFixed(2)} on {resetDate}</div>
                  </div>
                )}
              </div>

              <div style={{ marginTop: 12, fontSize: "var(--text-label)", color: "var(--text-label-faint)" }}>
                Billing managed securely via Stripe. Card details never stored on AgentGard servers.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
