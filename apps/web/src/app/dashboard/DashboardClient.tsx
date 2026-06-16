"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

type ApiKey = {
  id: string;
  name: string;
  environment: string;
  keyPreview: string;
  usageCount: number;
  createdAt: string;
};

type RecentScan = {
  id: string;
  input: string;
  safe: boolean;
  threats: string[];
  latencyMs: number;
  createdAt: string;
  confidence: number;
  flaggedSegment: string | null;
  detectionLayer: string;
};

type Props = {
  plan: string;
  scansUsed: number;
  scansLimit: number;
  threatsBlocked: number;
  avgLatencyMs: number;
  todayCount: number;
  hasStripeCustomer: boolean;
  keyPreview: string | null;
  recentScans: RecentScan[];
  apiKeys: ApiKey[];
};

export function DashboardClient({
  plan,
  scansUsed,
  scansLimit,
  threatsBlocked,
  avgLatencyMs,
  todayCount,
  hasStripeCustomer,
  keyPreview,
  recentScans,
  apiKeys,
}: Props) {
  const router = useRouter();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedMcpKey, setSelectedMcpKey] = useState(apiKeys[0]?.id ?? "");
  const [mcpLink, setMcpLink] = useState<string | null>(null);
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyEnv, setNewKeyEnv] = useState<"LIVE" | "TEST">("LIVE");
  const [createdKeyRaw, setCreatedKeyRaw] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiKey | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [portalLoading, setPortalLoading] = useState(false);
  const [copiedQuickStart, setCopiedQuickStart] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<string | null>(null);
  const [keysOpen, setKeysOpen] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);

  useEffect(() => {
    const k = localStorage.getItem("dashboard-keys-open");
    const m = localStorage.getItem("dashboard-mcp-open");
    if (k) setKeysOpen(k === "true");
    if (m) setMcpOpen(m === "true");
  }, []);
  useEffect(() => { localStorage.setItem("dashboard-keys-open", String(keysOpen)); }, [keysOpen]);
  useEffect(() => { localStorage.setItem("dashboard-mcp-open", String(mcpOpen)); }, [mcpOpen]);
  const [revealedKeyId, setRevealedKeyId] = useState<string | null>(null);

  const usagePercent = scansLimit > 0 ? Math.min((scansUsed / scansLimit) * 100, 100) : 0;
  const firstLiveKey = apiKeys.find((k) => k.environment === "LIVE");
  const remaining = scansLimit - scansUsed;
  const blockRate = scansUsed > 0 ? Math.round((threatsBlocked / scansUsed) * 100 * 10) / 10 : 0;

  const resetDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const resetLabel = resetDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const nextPlanMap: Record<string, string> = { FREE: "Starter", STARTER: "Pro", PRO: "Scale" };
  const nextPlan = nextPlanMap[plan] ?? null;
  const planDisplayName = plan === "FREE" ? "Free" : plan.charAt(0) + plan.slice(1).toLowerCase();
  const isNearLimit = usagePercent >= 80;

  const keyLimits: Record<string, number> = { FREE: 2, STARTER: 3, PRO: 10, SCALE: 999 };
  const keyLimit = keyLimits[plan] ?? 2;
  const atKeyLimit = apiKeys.length >= keyLimit;

  const [revealedKeyValue, setRevealedKeyValue] = useState<string | null>(null);

  async function handleRevealKey(keyId: string) {
    if (revealedKeyId === keyId) {
      setRevealedKeyId(null); setRevealedKeyValue(null); return;
    }
    try {
      const res = await fetch(`/api/keys/${keyId}/reveal`);
      if (!res.ok) throw new Error("Failed");
      const { key } = await res.json();
      setRevealedKeyId(keyId);
      setRevealedKeyValue(key);
      setTimeout(() => setRevealedKeyId((prev) => { if (prev === keyId) { setRevealedKeyValue(null); return null; } return prev; }), 30000);
    } catch {
      setRevealedKeyId(keyId);
      const k = apiKeys.find((k) => k.id === keyId);
      setRevealedKeyValue(k ? `ag_live_sk_${"•".repeat(8)}${k.keyPreview}` : null);
      setTimeout(() => setRevealedKeyId((prev) => { if (prev === keyId) { setRevealedKeyValue(null); return null; } return prev; }), 30000);
    }
  }

  async function handleCopy(keyId: string, preview: string) {
    const fullKey = revealedKeyId === keyId && revealedKeyValue ? revealedKeyValue : `ag_live_sk_${"•".repeat(12)}${preview}`;
    await navigator.clipboard.writeText(fullKey);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleCreateKey() {
    if (!newKeyName.trim()) return;
    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName.trim(), environment: newKeyEnv }),
    });
    if (res.ok) {
      const { data } = await res.json();
      setCreatedKeyRaw(data.key);
      setNewKeyName("");
    }
  }

  function handleCloseCreateModal() {
    setShowCreateModal(false);
    setCreatedKeyRaw(null);
    setNewKeyName("");
    setNewKeyEnv("LIVE");
    router.refresh();
  }

  async function handleDeleteKey() {
    if (!deleteTarget || deleteConfirmName !== deleteTarget.name) return;
    const res = await fetch(`/api/keys/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      setDeleteTarget(null);
      setDeleteConfirmName("");
      router.refresh();
    } else {
      const body = await res.json();
      alert(body.error ?? "Failed to delete key");
    }
  }

  async function handlePortal() {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const body = await res.json();
      if (res.ok && body.url) {
        window.location.href = body.url;
        return;
      }
      alert(body?.error ?? "Could not open the billing portal. Please try again.");
    } catch {
      alert("Could not open the billing portal. Please try again.");
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>

      {/* ━━━ Quick Start Card ━━━ */}
      {scansUsed === 0 && (
        <div style={{ marginBottom: 24 }}>
          <div
            className="ag-animate ag-delay-1"
            style={{
              background: "var(--bg-card-glass-heavy)",
              border: "1px solid rgba(246,130,31,0.25)",
              borderRadius: 12,
              padding: "20px 24px",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
              <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: "rgba(246,130,31,0.15)",
                  border: "1px solid rgba(246,130,31,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)", fontFamily: "var(--font-display)" }}>
                      Make your first scan
                    </span>
                    <span style={{
                      fontSize: "var(--text-badge)",
                      fontFamily: "var(--font-mono), monospace",
                      color: "#F6821F",
                      background: "rgba(246,130,31,0.15)",
                      border: "1px solid rgba(246,130,31,0.3)",
                      padding: "2px 8px",
                      borderRadius: 20,
                      letterSpacing: "0.05em",
                    }}>
                      STEP 1 OF 3
                    </span>
                  </div>
                  <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", margin: "0 0 14px", lineHeight: 1.5 }}>
                    Copy your API key and run one scan to see AgentGard protect your agent in real time.
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      onClick={async () => {
                        if (firstLiveKey) {
                          await navigator.clipboard.writeText(`ag_live_${"*".repeat(20)}${firstLiveKey.keyPreview}`);
                          setCopiedQuickStart(true);
                          setTimeout(() => setCopiedQuickStart(false), 2000);
                        }
                      }}
                      style={{
                        background: "#F6821F",
                        color: "#fff",
                        border: "none",
                        padding: "7px 16px",
                        borderRadius: 8,
                        fontSize: "var(--text-body-sm)",
                        fontWeight: 500,
                        cursor: "pointer",
                      }}
                    >
                      {copiedQuickStart ? "Copied!" : "Copy API Key"}
                    </button>
                    <a
                      href="/dashboard/docs"
                      style={{
                        background: "var(--btn-ghost-bg)",
                        color: "var(--text-secondary)",
                        border: "1px solid var(--border-input-glass)",
                        padding: "7px 16px",
                        borderRadius: 8,
                        fontSize: "var(--text-body-sm)",
                        cursor: "pointer",
                        textDecoration: "none",
                        display: "inline-block",
                      }}
                    >
                      View Quick Start &rarr;
                    </a>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexShrink: 0, marginTop: 2 }}>
                <div style={{ width: 20, height: 4, borderRadius: 2, background: "#F6821F" }} />
                <div style={{ width: 20, height: 4, borderRadius: 2, background: "var(--border-input-glass)" }} />
                <div style={{ width: 20, height: 4, borderRadius: 2, background: "var(--border-input-glass)" }} />
              </div>
            </div>
          </div>
          <div style={{ marginTop: 8, paddingLeft: 4 }}>
            <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)" }}>This card disappears after your first scan.</span>
          </div>
        </div>
      )}

      {/* ━━━ Stats Cards ━━━ */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 16 }}>

        {/* Total Scans */}
        <div className="ag-animate ag-delay-1" style={{
          borderRadius: 12, padding: 28, minHeight: 120,
          background: "var(--bg-card-glass)",
          border: "1px solid var(--border-card-glass)",
          boxShadow: "var(--shadow-stat)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Total Scans</span>
            <div
              onMouseEnter={() => setHoveredTooltip("scans")}
              onMouseLeave={() => setHoveredTooltip(null)}
              style={{
                position: "relative", width: 30, height: 30, borderRadius: 8,
                background: "rgba(246,130,31,0.12)", border: "1px solid rgba(246,130,31,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "default",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              {hoveredTooltip === "scans" && (
                <div style={{
                  position: "absolute", bottom: "calc(100% + 6px)", right: 0,
                  background: "var(--bg-card-glass)", border: "1px solid var(--border-input-glass)",
                  color: "var(--text-heading)", fontSize: "var(--text-badge)", padding: "4px 8px", borderRadius: 6,
                  whiteSpace: "nowrap", transition: "opacity 150ms ease",
                }}>API calls scanned</div>
              )}
            </div>
          </div>
          <div style={{ fontSize: "var(--text-stat)", fontWeight: 600, lineHeight: 1, marginBottom: 6, color: scansUsed === 0 ? "var(--text-label-faint)" : "#F6821F" }}>
            {scansUsed === 0 ? "—" : scansUsed.toLocaleString()}
          </div>
          {scansUsed === 0 ? (
            <a href="/dashboard/docs" style={{ fontSize: "var(--text-meta)", color: "#F6821F", textDecoration: "none" }}>Run your first scan &rarr;</a>
          ) : (
            <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>&uarr; {todayCount} today</div>
          )}
        </div>

        {/* Threats Blocked */}
        <div className="ag-animate ag-delay-2" style={{
          borderRadius: 12, padding: 28, minHeight: 120,
          background: scansUsed === 0
            ? "var(--bg-card-glass)"
            : threatsBlocked === 0
              ? "rgba(22,163,74,0.08)"
              : "rgba(220,38,38,0.08)",
          border: scansUsed === 0
            ? "1px solid var(--border-card-glass)"
            : threatsBlocked === 0
              ? "1px solid rgba(22,163,74,0.2)"
              : "1px solid rgba(220,38,38,0.25)",
          boxShadow: "var(--shadow-stat)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Threats Blocked</span>
            {scansUsed > 0 && (
              <span style={{
                fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4,
                background: threatsBlocked === 0 ? "rgba(22,163,74,0.15)" : "rgba(220,38,38,0.15)",
                color: threatsBlocked === 0 ? "#16A34A" : "#DC2626",
              }}>
                {threatsBlocked === 0 ? "ALL CLEAR" : "ALERT"}
              </span>
            )}
          </div>
          <div style={{
            fontSize: "var(--text-stat)", fontWeight: 600, lineHeight: 1, marginBottom: 6,
            color: scansUsed === 0 ? "var(--text-label-faint)" : threatsBlocked === 0 ? "#16A34A" : "#DC2626",
          }}>
            {scansUsed === 0 ? "—" : threatsBlocked.toLocaleString()}
          </div>
          <div style={{
            fontSize: "var(--text-meta)",
            color: scansUsed === 0 ? "var(--text-label-faint)" : threatsBlocked === 0 ? "#16A34A" : "#DC2626",
          }}>
            {scansUsed === 0 ? "No data yet" : threatsBlocked === 0 ? "No threats detected" : `${blockRate}% block rate`}
          </div>
        </div>

        {/* Avg Latency */}
        <div className="ag-animate ag-delay-3" style={{
          borderRadius: 12, padding: 28, minHeight: 120,
          background: "var(--bg-card-glass)",
          border: "1px solid var(--border-card-glass)",
          boxShadow: "var(--shadow-stat)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Avg Latency</span>
            <div
              onMouseEnter={() => setHoveredTooltip("latency")}
              onMouseLeave={() => setHoveredTooltip(null)}
              style={{
                position: "relative", width: 30, height: 30, borderRadius: 8,
                background: "rgba(22,163,74,0.12)", border: "1px solid rgba(22,163,74,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "default",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {hoveredTooltip === "latency" && (
                <div style={{
                  position: "absolute", bottom: "calc(100% + 6px)", right: 0,
                  background: "var(--bg-card-glass)", border: "1px solid var(--border-input-glass)",
                  color: "var(--text-heading)", fontSize: "var(--text-badge)", padding: "4px 8px", borderRadius: 6,
                  whiteSpace: "nowrap", transition: "opacity 150ms ease",
                }}>Time from input to verdict</div>
              )}
            </div>
          </div>
          <div style={{ fontSize: "var(--text-stat)", fontWeight: 600, lineHeight: 1, marginBottom: 6, color: scansUsed === 0 ? "var(--text-label-faint)" : "#16A34A" }}>
            {scansUsed === 0 ? "—" : <>{avgLatencyMs}<span style={{ fontSize: 16, fontWeight: 600 }}>ms</span></>}
          </div>
          <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>
            {scansUsed === 0 ? "No data yet" : avgLatencyMs < 50 ? "Heuristic fast-path" : "LLM fallback active"}
          </div>
        </div>

      </div>

      {/* ━━━ Plan Card ━━━ */}
      <div
        className="ag-animate ag-delay-5"
        style={{
          borderRadius: 12,
          padding: "36px 40px",
          position: "relative",
          overflow: "hidden",
          marginBottom: 16,
          background: "var(--bg-card-glass)",
          border: plan === "FREE"
            ? "1px solid rgba(246,130,31,0.2)"
            : isNearLimit
              ? "1px solid rgba(246,130,31,0.35)"
              : "1px solid var(--border-card-glass)",
          boxShadow: "var(--shadow-hero)",
        }}
      >
        {/* Subtle glow */}
        <div style={{
          position: "absolute", top: -60, right: -60,
          width: 280, height: 280,
          background: "radial-gradient(circle, rgba(246,130,31,0.1) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        {/* Top row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, position: "relative" }}>
          <div>
            <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>
              Current Plan
            </div>
            <div style={{
              fontSize: "var(--text-hero)",
              fontWeight: 600,
              color: plan === "FREE" ? "var(--text-heading)" : "#F6821F",
              lineHeight: 1,
              fontFamily: "var(--font-display)",
            }}>
              {planDisplayName}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
            {isNearLimit && nextPlan && (
              <span style={{
                fontSize: "var(--text-meta)",
                color: "#F59E0B",
                background: "rgba(245,158,11,0.1)",
                border: "1px solid rgba(245,158,11,0.25)",
                padding: "6px 14px",
                borderRadius: 6,
                fontWeight: 600,
              }}>
                {Math.round(usagePercent)}% used — upgrade soon
              </span>
            )}
            {plan === "FREE" && (
              <a
                href="/dashboard/billing"
                style={{
                  fontSize: "var(--text-body-sm)",
                  color: "#F6821F",
                  textDecoration: "none",
                  border: "1px solid rgba(246,130,31,0.3)",
                  padding: "8px 18px",
                  borderRadius: 8,
                  background: "rgba(246,130,31,0.08)",
                  cursor: "pointer",
                }}
              >
                Upgrade &rarr;
              </a>
            )}
            <button
              onClick={handlePortal}
              style={{
                fontSize: "var(--text-body-sm)",
                color: "var(--text-secondary)",
                background: "var(--bg-hover-glass)",
                border: "1px solid var(--border-strong-glass)",
                padding: "8px 18px",
                borderRadius: 8,
                cursor: "pointer",
              }}
            >
              {portalLoading ? "Loading..." : "Manage Plan"}
            </button>
          </div>
        </div>

        {/* Middle row */}
        <div style={{ display: "flex", alignItems: "center", marginBottom: 24, position: "relative" }}>
          <div>
            <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>
              API Usage
            </div>
            <div style={{ fontSize: "var(--text-body)", color: "var(--text-secondary)" }}>Monthly plan</div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>
              Scans Used
            </div>
            <div style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-heading)", fontFamily: "var(--font-display)" }}>
              {scansUsed.toLocaleString()}{" "}
              <span style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", fontWeight: 400 }}>/ {scansLimit.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Usage bar */}
        <div style={{
          width: "100%",
          height: 10,
          background: "var(--usage-bar-track)",
          borderRadius: 5,
          marginBottom: 12,
          overflow: "hidden",
          position: "relative",
        }}>
          <div style={{
            width: `${Math.max(usagePercent, scansUsed > 0 ? 0.08 : 0)}%`,
            height: "100%",
            background: isNearLimit
              ? "linear-gradient(90deg, #F6821F, #F59E0B)"
              : "#F6821F",
            borderRadius: 5,
            minWidth: scansUsed > 0 ? 6 : 0,
            transition: "width 500ms cubic-bezier(0.16, 1, 0.3, 1)",
          }} />
        </div>

        {/* Bottom row */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
          <div style={{
            fontSize: "var(--text-meta)",
            color: isNearLimit ? "#F59E0B" : "var(--text-label-faint)",
          }}>
            {remaining.toLocaleString()} scans remaining this month
            {isNearLimit && nextPlan && ` — consider upgrading to ${nextPlan}`}
          </div>
          <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Resets {resetLabel}</div>
        </div>
      </div>

      {/* ━━━ Recent Scans (HERO) ━━━ */}
      <div className="ag-animate ag-delay-6" style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, overflow: "hidden", marginBottom: 16, boxShadow: "var(--shadow-card)" }}>
        {scansUsed === 0 ? (
          <div style={{ padding: "48px 24px", textAlign: "center" }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ margin: "0 auto 12px", display: "block" }}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            <div style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", marginBottom: 6 }}>No scans yet</div>
            <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", marginBottom: 16 }}>Make your first API call to see AgentGard in action</div>
            <a href="/dashboard/docs" style={{ fontSize: "var(--text-meta)", color: "#F6821F", textDecoration: "none", border: "1px solid rgba(246,130,31,0.3)", padding: "6px 16px", borderRadius: 8, background: "rgba(246,130,31,0.08)" }}>View quick start &rarr;</a>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 24px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)" }}>Recent Scans</span>
                <span style={{ display: "flex", alignItems: "center", fontSize: "var(--text-label)", color: "#16A34A", fontFamily: "var(--font-mono), monospace", background: "rgba(22,163,74,0.08)", border: "1px solid rgba(22,163,74,0.15)", padding: "2px 8px", borderRadius: 20 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#16A34A", display: "inline-block", marginRight: 5, animation: "ag-pulse-dot 2s ease-in-out infinite" }} />LIVE
                </span>
              </div>
              <a href="/dashboard/scans" style={{ fontSize: "var(--text-body)", color: "var(--text-secondary)", textDecoration: "none", fontWeight: 500 }}>View all &rarr;</a>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 100px 160px 60px", gap: 12, padding: "0 20px 12px", borderBottom: "1px solid var(--border-strong-glass)" }}>
              {["Time", "Input", "Verdict", "Threat", "ms"].map((h) => (
                <div key={h} style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 500 }}>{h}</div>
              ))}
            </div>
            <div>
              {recentScans.map((scan, i) => {
                const isFlagged = !scan.safe;
                const fastFlagged = isFlagged && scan.latencyMs < 10;
                return (
                  <div key={scan.id} onClick={() => router.push(`/dashboard/scans?scan=${scan.id}`)} style={{
                    display: "grid", gridTemplateColumns: "140px 1fr 100px 160px 60px", gap: 12, alignItems: "center",
                    padding: isFlagged ? "0 20px 0 18px" : "0 20px", minHeight: 56,
                    borderBottom: i < recentScans.length - 1 ? "1px solid var(--border-divider)" : "none",
                    borderLeft: isFlagged ? "2px solid #DC2626" : "none", cursor: "pointer", transition: "background 150ms",
                  }} onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg-subtle-glass)"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
                    <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", fontFamily: "var(--font-mono), monospace" }}>
                      {new Date(scan.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })},{" "}
                      {new Date(scan.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                    </div>
                    <div style={{ fontSize: "var(--text-body-sm)", color: isFlagged ? "var(--text-heading)" : "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{scan.input}</div>
                    <div><span style={{ fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.05em", display: "inline-block", ...(scan.safe ? { background: "rgba(22,163,74,0.12)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" } : { background: "rgba(220,38,38,0.12)", border: "1px solid rgba(220,38,38,0.25)", color: "#DC2626" }) }}>{scan.safe ? "Safe" : "Flagged"}</span></div>
                    <div>{scan.safe ? <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-faint)" }}>&mdash;</span> : <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", letterSpacing: "0.03em", padding: "2px 8px", borderRadius: 4, display: "inline-block", background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626" }}>{scan.threats[0] ?? "UNKNOWN"}</span>}</div>
                    <div style={{ fontSize: "var(--text-body-sm)", fontFamily: "var(--font-mono), monospace", textAlign: "right", color: fastFlagged ? "#16A34A" : "var(--text-label-dim)", fontWeight: fastFlagged ? 600 : 400 }}>{scan.latencyMs}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: "12px 20px", borderTop: "1px solid var(--border-divider)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)" }}>Showing {recentScans.length} most recent scans</span>
              <a href="/dashboard/scans" style={{ fontSize: "var(--text-body)", color: "#F6821F", textDecoration: "none", fontWeight: 500 }}>View all scans &rarr;</a>
            </div>
          </>
        )}
      </div>

      {/* ━━━ API Keys (collapsible) ━━━ */}
      <div className="ag-animate ag-delay-7" style={{ marginBottom: 16, boxShadow: "var(--shadow-subtle)" }}>
        {/* Collapsed header row */}
        <div onClick={() => setKeysOpen(!keysOpen)} style={{
          background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)",
          borderRadius: keysOpen ? "12px 12px 0 0" : 12,
          padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></svg>
            <span style={{ fontSize: "var(--text-body)", fontWeight: 500, color: "var(--text-heading)" }}>API Keys</span>
            <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", padding: "1px 8px", borderRadius: 20 }}>{apiKeys.length} keys</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {!keysOpen && firstLiveKey && (
              <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)", fontFamily: "var(--font-mono), monospace" }}>{firstLiveKey.name} &middot; ag_live_sk_{"•".repeat(4)}{firstLiveKey.keyPreview}</span>
            )}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="2" strokeLinecap="round" style={{ transform: keysOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 200ms" }}><polyline points="6 9 12 15 18 9" /></svg>
          </div>
        </div>
        {/* Expandable content */}
        <div style={{ maxHeight: keysOpen ? 2000 : 0, overflow: "hidden", transition: "max-height 300ms ease" }}>
          <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderTop: "none", borderRadius: "0 0 12px 12px", padding: 28 }}>
            {/* Header with count pill + Add Key button */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)" }}>API Keys</span>
                <span style={{
                  fontSize: "var(--text-label)",
                  padding: "2px 8px",
                  borderRadius: 20,
                  color: atKeyLimit ? "#DC2626" : "var(--text-label-dim)",
                  background: atKeyLimit ? "rgba(220,38,38,0.08)" : "var(--bg-hover-glass)",
                  border: atKeyLimit ? "1px solid rgba(220,38,38,0.2)" : "1px solid var(--border-strong-glass)",
                }}>
                  {apiKeys.length} / {keyLimit === 999 ? "\u221E" : keyLimit}
                </span>
              </div>
              <button
                onClick={atKeyLimit ? undefined : () => setShowCreateModal(true)}
                title={atKeyLimit ? "Upgrade to add more keys" : "Add API key"}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: "var(--text-meta)",
                  color: atKeyLimit ? "var(--text-label-dim)" : "var(--text-secondary)",
                  background: "var(--btn-secondary-bg)",
                  border: "1px solid var(--border-strong-glass)",
                  padding: "6px 12px",
                  borderRadius: 8,
                  cursor: atKeyLimit ? "not-allowed" : "pointer",
                  opacity: atKeyLimit ? 0.5 : 1,
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Key
              </button>
            </div>

            {/* Column headers */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "2fr 80px 60px 1fr auto",
              gap: 12,
              paddingBottom: 10,
              borderBottom: "1px solid var(--border-strong-glass)",
            }}>
              {["Name", "Type", "Usage", "Key", "Options"].map((h) => (
                <div key={h} style={{
                  fontSize: "var(--text-label)",
                  color: "var(--text-label-dim)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontWeight: 500,
                }}>
                  {h}
                </div>
              ))}
            </div>

            {/* Rows */}
            {apiKeys.map((k, i) => (
              <div
                key={k.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "2fr 80px 60px 1fr auto",
                  gap: 12,
                  alignItems: "center",
                  padding: "14px 0",
                  borderBottom: i < apiKeys.length - 1 ? "1px solid var(--border-divider)" : "none",
                }}
              >
                {/* Name */}
                <div style={{ fontSize: "var(--text-body)", color: "var(--text-heading)", fontWeight: 500 }}>{k.name}</div>

                {/* Type badge */}
                <div>
                  <span style={{
                    fontSize: "var(--text-badge)",
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 4,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    ...(k.environment === "LIVE"
                      ? { background: "rgba(246,130,31,0.12)", border: "1px solid rgba(246,130,31,0.25)", color: "#F6821F" }
                      : { background: "var(--bg-hover-glass)", border: "1px solid var(--border-input-glass)", color: "var(--text-secondary)" }),
                  }}>
                    {k.environment === "LIVE" ? "Live" : "Test"}
                  </span>
                </div>

                {/* Usage */}
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace" }}>
                  {k.usageCount}
                </div>

                {/* Key */}
                <div>
                  <span style={{
                    display: "inline-block",
                    background: revealedKeyId === k.id ? "rgba(246,130,31,0.08)" : "var(--usage-bar-track)",
                    border: revealedKeyId === k.id ? "1px solid rgba(246,130,31,0.3)" : "1px solid var(--border-strong-glass)",
                    borderRadius: 6,
                    padding: "3px 10px",
                    fontSize: "var(--text-meta)",
                    fontFamily: "var(--font-mono), monospace",
                    color: revealedKeyId === k.id ? "#F6821F" : "var(--text-secondary)",
                    letterSpacing: "0.02em",
                  }}>
                    {revealedKeyId === k.id && revealedKeyValue ? revealedKeyValue : `ag_live_sk_${"•".repeat(12)}${k.keyPreview}`}
                  </span>
                </div>

                {/* Options */}
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {/* Reveal */}
                  <button
                    onClick={() => handleRevealKey(k.id)}
                    title="Reveal key"
                    style={{
                      width: 28, height: 28, borderRadius: 6,
                      background: "var(--btn-secondary-bg)",
                      border: "1px solid var(--border-card-glass)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", transition: "all 150ms",
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>

                  {/* Copy */}
                  <button
                    onClick={() => handleCopy(k.id, k.keyPreview)}
                    title="Copy key"
                    style={{
                      width: 28, height: 28, borderRadius: 6,
                      background: "var(--btn-secondary-bg)",
                      border: "1px solid var(--border-card-glass)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", transition: "all 150ms",
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={copiedKey === k.id ? "#16A34A" : "#888"} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => setDeleteTarget(k)}
                    title="Delete key"
                    style={{
                      width: 28, height: 28, borderRadius: 6,
                      background: "rgba(220,38,38,0.06)",
                      border: "1px solid rgba(220,38,38,0.12)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", transition: "all 150ms",
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}

            {/* Empty state */}
            {apiKeys.length === 0 && (
              <div style={{ textAlign: "center", padding: 32 }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 10 }}>
                  <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
                </svg>
                <div style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)", marginBottom: 8 }}>No API keys yet</div>
                <button
                  onClick={() => setShowCreateModal(true)}
                  style={{
                    fontSize: "var(--text-body-sm)",
                    color: "#F6821F",
                    background: "rgba(246,130,31,0.1)",
                    border: "1px solid rgba(246,130,31,0.25)",
                    borderRadius: 8,
                    padding: "8px 16px",
                    cursor: "pointer",
                  }}
                >
                  + Create your first key
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ━━━ Remote MCP (collapsible) ━━━ */}
      <div className="ag-animate ag-delay-8" style={{ marginBottom: 16, boxShadow: "var(--shadow-subtle)" }}>
        <div onClick={() => setMcpOpen(!mcpOpen)} style={{
          background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)",
          borderRadius: mcpOpen ? "12px 12px 0 0" : 12,
          padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
            <span style={{ fontSize: "var(--text-body)", fontWeight: 500, color: "var(--text-heading)" }}>Remote MCP</span>
            <span style={{ fontSize: "var(--text-badge)", fontWeight: 600, background: "rgba(246,130,31,0.12)", border: "1px solid rgba(246,130,31,0.25)", color: "#F6821F", padding: "1px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>BETA</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {!mcpOpen && <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Generate MCP link for your AI tools</span>}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="2" strokeLinecap="round" style={{ transform: mcpOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 200ms" }}><polyline points="6 9 12 15 18 9" /></svg>
          </div>
        </div>
        <div style={{ maxHeight: mcpOpen ? 2000 : 0, overflow: "hidden", transition: "max-height 300ms ease" }}>
          <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderTop: "none", borderRadius: "0 0 12px 12px", padding: 28 }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                  <span style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)" }}>Remote MCP</span>
                  <span style={{
                    fontSize: "var(--text-badge)",
                    fontWeight: 600,
                    background: "rgba(246,130,31,0.12)",
                    border: "1px solid rgba(246,130,31,0.25)",
                    color: "#F6821F",
                    padding: "1px 6px",
                    borderRadius: 4,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}>
                    BETA
                  </span>
                </div>
                <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", lineHeight: 1.5, maxWidth: 520, margin: 0 }}>
                  Connect Claude Code, Cursor, or Windsurf directly to AgentGard. Select a key and generate your MCP connection URL.
                </p>
              </div>
              <a
                href="https://docs.agentgard.dev/mcp"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textDecoration: "none", whiteSpace: "nowrap", marginTop: 4 }}
              >
                Learn more &#8599;
              </a>
            </div>

            {/* Divider */}
            <div style={{ height: 1, background: "var(--divider-line)", marginBottom: 20 }} />

            {/* Action row */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
                  API Key
                </div>
                <div style={{ position: "relative" }}>
                  <select
                    value={selectedMcpKey}
                    onChange={(e) => { setSelectedMcpKey(e.target.value); setMcpLink(null); }}
                    style={{
                      background: "var(--bg-hover-glass)",
                      border: "1px solid var(--border-input-glass)",
                      color: "var(--text-secondary)",
                      fontSize: "var(--text-body-sm)",
                      padding: "8px 32px 8px 12px",
                      borderRadius: 8,
                      width: 200,
                      appearance: "none",
                      cursor: "pointer",
                      outline: "none",
                    }}
                  >
                    {apiKeys.map((k) => (
                      <option key={k.id} value={k.id}>{k.name}</option>
                    ))}
                  </select>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="3" strokeLinecap="round" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>
              <button
                onClick={() => {
                  const key = apiKeys.find((k) => k.id === selectedMcpKey);
                  if (key) {
                    setMcpLink(`https://mcp.agentgard.dev/sse?key=ag_live_${"•".repeat(12)}${key.keyPreview}`);
                  }
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: "rgba(246,130,31,0.1)",
                  border: "1px solid rgba(246,130,31,0.25)",
                  color: "#F6821F",
                  fontSize: "var(--text-body-sm)",
                  fontWeight: 500,
                  padding: "8px 16px",
                  borderRadius: 8,
                  cursor: "pointer",
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                Generate MCP Link
              </button>
            </div>

            {/* Generated URL */}
            {mcpLink && (
              <>
                <div style={{
                  background: "var(--bg-subtle-glass)",
                  border: "1px solid var(--border-card-glass)",
                  borderRadius: 8,
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}>
                  <code style={{
                    fontFamily: "var(--font-mono), monospace",
                    fontSize: "var(--text-meta)",
                    color: "var(--text-secondary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    flex: 1,
                  }}>
                    {mcpLink}
                  </code>
                  <button
                    onClick={async () => {
                      const key = apiKeys.find((k) => k.id === selectedMcpKey);
                      const fullUrl = key
                        ? `https://mcp.agentgard.dev/sse?key=ag_live_sk_${key.keyPreview}`
                        : mcpLink;
                      await navigator.clipboard.writeText(fullUrl);
                      setCopiedMcp(true);
                      setTimeout(() => setCopiedMcp(false), 2000);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      background: "rgba(246,130,31,0.08)",
                      border: "1px solid rgba(246,130,31,0.2)",
                      color: copiedMcp ? "#16A34A" : "#F6821F",
                      fontSize: "var(--text-meta)",
                      fontWeight: 500,
                      padding: "6px 12px",
                      borderRadius: 6,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      flexShrink: 0,
                      transition: "color 150ms",
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    {copiedMcp ? "Copied!" : "Copy URL"}
                  </button>
                </div>

                <div style={{ marginTop: 12, fontSize: "var(--text-label)", color: "var(--text-label-faint)", lineHeight: 1.6 }}>
                  Paste this URL into your Cursor MCP settings or Claude Code config. The key is embedded — keep it private.
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ━━━ Footer ━━━ */}
      <div
        className="ag-card ag-animate ag-delay-9"
        style={{
          padding: "20px 32px",
          marginBottom: 48,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)" }}>
          Have questions, feedback or need support? We&apos;d love to hear from you!
        </span>
        <a
          href="mailto:hello@agentgard.dev"
          style={{
            fontSize: "var(--text-body-sm)",
            fontWeight: 600,
            color: "var(--text-primary)",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-hover)",
            borderRadius: 8,
            padding: "10px 24px",
            textDecoration: "none",
            transition: "all 150ms ease",
          }}
        >
          Contact us
        </a>
      </div>

      {/* ━━━ Create Key Modal ━━━ */}
      {showCreateModal && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
          onClick={() => !createdKeyRaw && handleCloseCreateModal()}
        >
          <div onClick={(e) => e.stopPropagation()} style={{
            background: "var(--bg-card)", border: "1px solid var(--border-hover)",
            borderRadius: 16, padding: "32px", width: 440,
            boxShadow: "var(--shadow-modal)",
          }}>
            {!createdKeyRaw ? (
              <>
                <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-primary)", fontFamily: "var(--font-display)", marginBottom: 24 }}>Create API Key</h3>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: "var(--text-meta)", color: "var(--text-muted)", display: "block", marginBottom: 6 }}>Name</label>
                  <input type="text" value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)} placeholder="e.g. production, staging"
                    style={{ width: "100%", padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: 8, outline: "none", color: "var(--text-primary)", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: "var(--text-meta)", color: "var(--text-muted)", display: "block", marginBottom: 6 }}>Environment</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    {(["LIVE", "TEST"] as const).map((env) => (
                      <button key={env} onClick={() => setNewKeyEnv(env)} style={{
                        flex: 1, padding: "10px 0", fontSize: "var(--text-meta)", fontWeight: 600,
                        border: `1px solid ${newKeyEnv === env ? "rgba(246,130,31,0.3)" : "var(--border)"}`, borderRadius: 8,
                        background: newKeyEnv === env ? "var(--accent-glow)" : "var(--bg-elevated)",
                        color: newKeyEnv === env ? "#F6821F" : "var(--text-secondary)", cursor: "pointer",
                      }}>{env}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button onClick={handleCloseCreateModal} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Cancel</button>
                  <button onClick={handleCreateKey} disabled={!newKeyName.trim()} style={{
                    fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8,
                    background: newKeyName.trim() ? "#F6821F" : "var(--bg-elevated)", color: newKeyName.trim() ? "#fff" : "var(--text-muted)",
                    cursor: newKeyName.trim() ? "pointer" : "not-allowed",
                  }}>Create Key</button>
                </div>
              </>
            ) : (
              <>
                <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-primary)", fontFamily: "var(--font-display)", marginBottom: 8 }}>Key Created</h3>
                <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", marginBottom: 16 }}>Copy this key now. You won&apos;t see it again.</p>
                <div className="ag-key-pill" style={{
                  borderRadius: 10, padding: "14px 18px",
                  fontFamily: "var(--font-mono), monospace", fontSize: "var(--text-body-sm)", color: "var(--text-primary)",
                  wordBreak: "break-all", marginBottom: 20,
                }}>{createdKeyRaw}</div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button onClick={async () => {
                    await navigator.clipboard.writeText(createdKeyRaw);
                    setCopiedKey("new");
                    setTimeout(() => setCopiedKey(null), 2000);
                  }} style={{
                    fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8,
                    background: copiedKey === "new" ? "#22C55E" : "#F6821F", color: "#fff", cursor: "pointer",
                  }}>{copiedKey === "new" ? "Copied!" : "Copy Key"}</button>
                  <button onClick={handleCloseCreateModal} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Done</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ━━━ Delete Key Modal ━━━ */}
      {deleteTarget && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
          onClick={() => { setDeleteTarget(null); setDeleteConfirmName(""); }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{
            background: "var(--bg-card)", border: "1px solid var(--border-hover)",
            borderRadius: 16, padding: "32px", width: 420,
            boxShadow: "var(--shadow-modal)",
          }}>
            <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "#EF4444", fontFamily: "var(--font-display)", marginBottom: 8 }}>Delete API Key</h3>
            <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)", marginBottom: 16 }}>
              This action cannot be undone. Type <strong style={{ color: "var(--text-primary)" }}>{deleteTarget.name}</strong> to confirm.
            </p>
            <input type="text" value={deleteConfirmName} onChange={(e) => setDeleteConfirmName(e.target.value)} placeholder={deleteTarget.name}
              style={{ width: "100%", padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--bg-input)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 8, outline: "none", color: "var(--text-primary)", marginBottom: 20, boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => { setDeleteTarget(null); setDeleteConfirmName(""); }} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Cancel</button>
              <button onClick={handleDeleteKey} disabled={deleteConfirmName !== deleteTarget.name} style={{
                fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8,
                background: deleteConfirmName === deleteTarget.name ? "#EF4444" : "var(--bg-elevated)",
                color: deleteConfirmName === deleteTarget.name ? "#fff" : "var(--text-muted)",
                cursor: deleteConfirmName === deleteTarget.name ? "pointer" : "not-allowed",
              }}>Delete Key</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
