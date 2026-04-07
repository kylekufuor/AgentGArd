"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ThreatConfigPanel } from "@/components/settings/ThreatConfigPanel";

const MONO = "var(--font-mono), monospace";
type Tab = "keys" | "webhooks" | "account";

type ApiKey = { id: string; name: string; environment: string; keyPreview: string; usageCount: number; createdAt: string };
type WebhookData = { id: string; url: string; events: string[]; isActive: boolean; secretPreview: string } | null;
type Notifications = { usageAlerts: boolean; usageThreshold: number; threatAlerts: boolean; threatAlertFrequency: string; marketingEmails: boolean };

type Props = {
  email: string; displayName: string; plan: string; scansUsed: number; scansLimit: number;
  keyLimit: number; canAddKeys: boolean; isProPlus: boolean;
  apiKeys: ApiKey[]; webhook: WebhookData; notifications: Notifications; initialTab: Tab;
};

const WEBHOOK_EVENTS = [
  { id: "scan.flagged", label: "scan.flagged", desc: "When a scan is flagged as unsafe" },
  { id: "scan.completed", label: "scan.completed", desc: "When any scan completes" },
  { id: "key.created", label: "key.created", desc: "When a new API key is created" },
  { id: "key.revoked", label: "key.revoked", desc: "When an API key is revoked" },
];

// ─── Toggle component ───
function Toggle({ on, onChange, disabled }: { on: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <button onClick={disabled ? undefined : onChange} style={{
      width: 36, height: 20, borderRadius: 10, padding: 2, border: "none",
      background: disabled ? "var(--toggle-off-bg)" : on ? "#16A34A" : "var(--toggle-off-bg)",
      cursor: disabled ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center",
      transition: "background 200ms", flexShrink: 0,
    }}>
      <div style={{
        width: 16, height: 16, borderRadius: "50%", background: "white",
        transform: on && !disabled ? "translateX(16px)" : "translateX(0)",
        transition: "transform 200ms", opacity: disabled ? 0.4 : on ? 1 : 0.5,
      }} />
    </button>
  );
}

export function SettingsClient({
  email, displayName: initialDisplayName, plan, scansUsed, scansLimit,
  keyLimit, canAddKeys: initialCanAdd, isProPlus, apiKeys, webhook,
  notifications: initNotif, initialTab,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>(initialTab);

  // ── Keys state ──
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyEnv, setNewKeyEnv] = useState<"LIVE" | "TEST">("LIVE");
  const [createdKeyRaw, setCreatedKeyRaw] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiKey | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [revealedKeyId, setRevealedKeyId] = useState<string | null>(null);
  const [revealedKeyValue, setRevealedKeyValue] = useState<string | null>(null);
  const [revealCountdown, setRevealCountdown] = useState(0);
  const [renamingKeyId, setRenamingKeyId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const revealTimerRef = useRef<ReturnType<typeof setInterval>>(undefined);

  // Countdown effect for reveal
  useEffect(() => {
    if (revealCountdown <= 0 && revealedKeyId) {
      setRevealedKeyId(null);
      setRevealedKeyValue(null);
      clearInterval(revealTimerRef.current);
    }
  }, [revealCountdown, revealedKeyId]);

  // ── Webhook state ──
  const [webhookUrl, setWebhookUrl] = useState(webhook?.url ?? "");
  const [webhookEvents, setWebhookEvents] = useState<Set<string>>(new Set(webhook?.events ?? ["scan.flagged"]));
  const [webhookSaving, setWebhookSaving] = useState(false);
  const [webhookSaved, setWebhookSaved] = useState(false);
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);
  const [revealSecret, setRevealSecret] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [testStatus, setTestStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [testResult, setTestResult] = useState<{ statusCode?: number; latencyMs?: number; url?: string; error?: string } | null>(null);

  // ── Account state ──
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [editingName, setEditingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  // ── Notification state ──
  const [usageAlerts, setUsageAlerts] = useState(initNotif.usageAlerts);
  const [usageThreshold, setUsageThreshold] = useState(initNotif.usageThreshold);
  const [threatAlerts, setThreatAlerts] = useState(initNotif.threatAlerts);
  const [threatFreq, setThreatFreq] = useState(initNotif.threatAlertFrequency);
  const [marketingEmails, setMarketingEmails] = useState(initNotif.marketingEmails);

  // ── Danger state ──
  const [showRevokeAll, setShowRevokeAll] = useState(false);
  const [revokeConfirm, setRevokeConfirm] = useState("");
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const thresholdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const canAddKeys = initialCanAdd && apiKeys.length < keyLimit;
  const atKeyLimit = keyLimit < 999 && apiKeys.length >= keyLimit;
  const planDisplay = plan === "FREE" ? "Free" : plan.charAt(0) + plan.slice(1).toLowerCase();

  function switchTab(t: Tab) {
    setTab(t);
    const p = new URLSearchParams(searchParams.toString());
    p.set("tab", t);
    router.push(`/dashboard/settings?${p}`, { scroll: false });
  }

  // ── Notification API helper ──
  const patchNotif = useCallback(async (data: Record<string, unknown>) => {
    await fetch("/api/user/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  }, []);

  // ── Key handlers ──
  async function handleCopy(keyId: string, preview: string) {
    const fullKey = revealedKeyId === keyId && revealedKeyValue ? revealedKeyValue : `ag_live_sk_${"•".repeat(12)}${preview}`;
    await navigator.clipboard.writeText(fullKey);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleCreateKey() {
    if (!newKeyName.trim()) return;
    const res = await fetch("/api/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newKeyName.trim(), environment: newKeyEnv }) });
    if (res.ok) { const { data } = await res.json(); setCreatedKeyRaw(data.key); setNewKeyName(""); }
  }

  function handleCloseCreateModal() {
    setShowCreateModal(false); setCreatedKeyRaw(null); setNewKeyName(""); setNewKeyEnv("LIVE"); router.refresh();
  }

  async function handleRevealKey(keyId: string) {
    if (revealedKeyId === keyId) {
      setRevealedKeyId(null); setRevealedKeyValue(null); setRevealCountdown(0);
      clearInterval(revealTimerRef.current); return;
    }
    try {
      const res = await fetch(`/api/keys/${keyId}/reveal`);
      if (!res.ok) throw new Error("Failed to reveal key");
      const { key } = await res.json();
      setRevealedKeyId(keyId);
      setRevealedKeyValue(key);
      setRevealCountdown(30);
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = setInterval(() => {
        setRevealCountdown((c) => { if (c <= 1) { clearInterval(revealTimerRef.current); return 0; } return c - 1; });
      }, 1000);
    } catch {
      const k = apiKeys.find((k) => k.id === keyId);
      if (!k) return;
      setRevealedKeyId(keyId);
      setRevealedKeyValue(`ag_live_sk_${"•".repeat(8)}${k.keyPreview}`);
      setRevealCountdown(30);
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = setInterval(() => {
        setRevealCountdown((c) => { if (c <= 1) { clearInterval(revealTimerRef.current); return 0; } return c - 1; });
      }, 1000);
    }
  }

  async function handleRenameKey(keyId: string) {
    if (!renameValue.trim()) return;
    await fetch(`/api/keys/${keyId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: renameValue.trim() }) });
    setRenamingKeyId(null); setRenameValue(""); router.refresh();
  }

  async function handleDeleteKey() {
    if (!deleteTarget || deleteConfirmName !== deleteTarget.name) return;
    if (apiKeys.length <= 1) { alert("Cannot delete your only API key"); return; }
    const res = await fetch(`/api/keys/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) { setDeleteTarget(null); setDeleteConfirmName(""); router.refresh(); }
  }

  // ── Webhook handlers ──
  async function handleSaveWebhook() {
    if (!webhookUrl.startsWith("https://") || webhookEvents.size === 0) return;
    setWebhookSaving(true);
    const res = await fetch("/api/webhooks/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: webhookUrl, events: Array.from(webhookEvents) }) });
    if (res.ok) { const { data } = await res.json(); if (data.secret) setWebhookSecret(data.secret); setWebhookSaved(true); setTimeout(() => setWebhookSaved(false), 3000); router.refresh(); }
    setWebhookSaving(false);
  }

  // ── Account handlers ──
  async function handleSaveName() {
    const res = await fetch("/api/user", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName }) });
    if (res.ok) { setNameSaved(true); setEditingName(false); setTimeout(() => setNameSaved(false), 3000); }
  }

  async function handleRevokeAll() {
    if (revokeConfirm !== "REVOKE") return;
    await fetch("/api/keys/all", { method: "DELETE" });
    setShowRevokeAll(false); setRevokeConfirm(""); router.refresh();
  }

  async function handleDeleteAccount() {
    if (deleteConfirmText !== "DELETE") return;
    setDeleting(true);
    const res = await fetch("/api/user", { method: "DELETE" });
    if (res.ok) window.location.href = "/sign-up";
    setDeleting(false);
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>

      {/* ── Tabs ── */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border-card-glass)", marginBottom: 24 }}>
        {(["keys", "webhooks", "account"] as const).map((t) => (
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

      {/* ════════════════════ KEYS TAB ════════════════════ */}
      {tab === "keys" && (
        <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, overflow: "hidden", boxShadow: "var(--shadow-card)" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border-card-glass)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)" }}>API Keys</span>
              <span style={{
                fontSize: "var(--text-label)", padding: "1px 8px", borderRadius: 20,
                ...(atKeyLimit
                  ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                  : { background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", color: "var(--text-label-dim)" }),
              }}>
                {apiKeys.length} / {keyLimit >= 999 ? "∞" : keyLimit}{atKeyLimit ? " — limit reached" : ""}
              </span>
            </div>
            <button onClick={() => canAddKeys && setShowCreateModal(true)} disabled={!canAddKeys} style={{
              display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--text-meta)",
              color: canAddKeys ? "var(--text-secondary)" : "var(--text-label-faint)",
              background: canAddKeys ? "var(--btn-secondary-bg)" : "var(--bg-subtle-glass)",
              border: canAddKeys ? "1px solid var(--border-strong-glass)" : "1px solid var(--border-subtle-glass)",
              padding: "6px 12px", borderRadius: 8, cursor: canAddKeys ? "pointer" : "not-allowed",
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
              Add Key
            </button>
          </div>

          {/* Column headers */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 70px 1fr auto", gap: 14, padding: "10px 20px", borderBottom: "1px solid var(--border-strong-glass)" }}>
            {["Name", "Type", "Usage", "Key", "Options"].map((h) => (
              <div key={h} style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 500 }}>{h}</div>
            ))}
          </div>

          {/* Rows */}
          <div>
            {apiKeys.map((k, i) => {
              const isRevealed = revealedKeyId === k.id;
              return (
                <div key={k.id}>
                <div style={{
                  display: "grid", gridTemplateColumns: "1fr 80px 70px 1fr auto", gap: 14, alignItems: "center",
                  padding: isRevealed ? "13px 20px 13px 18px" : "13px 20px",
                  background: isRevealed ? "rgba(246,130,31,0.03)" : "transparent",
                  borderLeft: isRevealed ? "2px solid rgba(246,130,31,0.3)" : "none",
                }}>
                  {/* Name (double-click to rename) */}
                  <div>
                    {renamingKeyId === k.id ? (
                      <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleRenameKey(k.id); if (e.key === "Escape") { setRenamingKeyId(null); setRenameValue(""); } }}
                        onBlur={() => handleRenameKey(k.id)} autoFocus
                        style={{ fontSize: "var(--text-body)", color: "var(--text-heading)", fontWeight: 500, background: "var(--btn-secondary-bg)", border: "1px solid rgba(246,130,31,0.3)", borderRadius: 6, padding: "2px 8px", outline: "none", width: "100%" }} />
                    ) : (
                      <div onDoubleClick={() => { setRenamingKeyId(k.id); setRenameValue(k.name); }}
                        style={{ fontSize: "var(--text-body)", color: "var(--text-heading)", fontWeight: 500, cursor: "default" }} title="Double-click to rename">
                        {k.name}
                      </div>
                    )}
                  </div>

                  {/* Type */}
                  <div><span style={{ fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.05em", ...(k.environment === "LIVE" ? { background: "rgba(246,130,31,0.12)", border: "1px solid rgba(246,130,31,0.25)", color: "#F6821F" } : { background: "var(--bg-hover-glass)", border: "1px solid var(--border-input-glass)", color: "var(--text-secondary)" }) }}>{k.environment === "LIVE" ? "Live" : "Test"}</span></div>

                  {/* Usage */}
                  <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", fontFamily: MONO }}>{k.usageCount.toLocaleString()}</div>

                  {/* Key */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{
                      display: "inline-block", borderRadius: 6, padding: "3px 10px", fontSize: "var(--text-label)", fontFamily: MONO, letterSpacing: "0.02em",
                      ...(isRevealed
                        ? { background: "rgba(246,130,31,0.08)", border: "1px solid rgba(246,130,31,0.25)", color: "#F6821F" }
                        : { background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", color: "var(--text-secondary)" }),
                    }}>
                      {isRevealed ? revealedKeyValue : `ag_live_sk_${"•".repeat(8)}${k.keyPreview}`}
                    </span>
                    {isRevealed && (
                      <span style={{ fontSize: "var(--text-badge)", color: "var(--text-label-dim)", fontFamily: MONO }}>hides in {revealCountdown}s</span>
                    )}
                  </div>

                  {/* Options */}
                  <div style={{ display: "flex", gap: 6 }}>
                    {/* Reveal / Hide */}
                    <button onClick={() => handleRevealKey(k.id)} style={{
                      width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                      background: isRevealed ? "rgba(246,130,31,0.08)" : "var(--btn-secondary-bg)",
                      border: isRevealed ? "1px solid rgba(246,130,31,0.2)" : "1px solid var(--border-card-glass)",
                    }}>
                      {isRevealed ? (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="3.5" strokeLinecap="round">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3.5" strokeLinecap="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>

                    {/* Copy */}
                    <button onClick={() => handleCopy(k.id, k.keyPreview)} style={{
                      width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                      background: copiedKey === k.id ? "rgba(22,163,74,0.08)" : isRevealed ? "rgba(22,163,74,0.08)" : "var(--btn-secondary-bg)",
                      border: copiedKey === k.id ? "1px solid rgba(22,163,74,0.2)" : "1px solid var(--border-card-glass)",
                    }}>
                      {copiedKey === k.id ? (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                      ) : (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                      )}
                    </button>

                    {/* Delete */}
                    <button onClick={() => setDeleteTarget(k)} style={{
                      width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                      background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.12)",
                    }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
                    </button>
                  </div>
                </div>
                <ThreatConfigPanel keyId={k.id} keyName={k.name} />
                </div>
              );
            })}
            {apiKeys.length === 0 && <div style={{ padding: "32px 0", textAlign: "center", color: "var(--text-label-faint)", fontSize: "var(--text-body-sm)" }}>No API keys. Create one to get started.</div>}
          </div>

          {/* Upgrade nudge */}
          {atKeyLimit && plan === "FREE" && (
            <div style={{ padding: "12px 20px", borderTop: "1px solid var(--border-divider)", background: "rgba(246,130,31,0.03)" }}>
              <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Free plan allows 2 keys. <a href="/dashboard/billing" style={{ color: "#F6821F", textDecoration: "none" }}>Upgrade to Starter for 5 keys &rarr;</a></span>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════ WEBHOOKS TAB ════════════════════ */}
      {tab === "webhooks" && (
        <div>
          {!isProPlus ? (
            /* ── Locked state ── */
            <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, boxShadow: "var(--shadow-card)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 16, marginBottom: 24 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="3" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-label-dim)", marginBottom: 4 }}>Webhooks</div>
                  <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-faint)", lineHeight: 1.5, maxWidth: 480 }}>Receive real-time HTTP notifications when scans are flagged, keys are created, and more. Available on Starter and above.</div>
                  <a href="/dashboard/billing" style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--text-body-sm)", color: "#F6821F", marginTop: 12, border: "1px solid rgba(246,130,31,0.25)", padding: "7px 16px", borderRadius: 8, background: "rgba(246,130,31,0.08)", textDecoration: "none" }}>Upgrade to Starter &mdash; $10/mo &rarr;</a>
                </div>
              </div>
              {/* Grayed preview */}
              <div style={{ opacity: 0.2, pointerEvents: "none" }}>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Endpoint URL</div>
                <div style={{ background: "var(--btn-secondary-bg)", border: "1px solid var(--border-input-glass)", borderRadius: 8, padding: "10px 14px", fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 16 }}>https://your-app.com/webhooks</div>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Events</div>
                <div style={{ marginBottom: 16 }}>
                  {[{ id: "scan.flagged" }, { id: "scan.completed" }].map((ev) => (
                    <div key={ev.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--border-divider)" }}>
                      <div style={{ width: 16, height: 16, borderRadius: 4, border: "1px solid var(--border-input-glass)" }} />
                      <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", fontFamily: MONO }}>{ev.id}</span>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Signing secret</div>
                <div style={{ background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", borderRadius: 8, padding: "10px 14px", fontSize: "var(--text-meta)", fontFamily: MONO, color: "var(--text-secondary)" }}>whsec_{"•".repeat(20)}</div>
              </div>
            </div>
          ) : (
            /* ── Active state ── */
            <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, boxShadow: "var(--shadow-card)" }}>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: "var(--text-section-title)", fontWeight: 600, color: "var(--text-heading)", marginBottom: 3 }}>Webhooks</div>
                  <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)" }}>Receive real-time HTTP notifications on your endpoint.</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: webhookUrl ? "#16A34A" : "var(--text-label-dim)" }} />
                  <span style={{ fontSize: "var(--text-meta)", color: webhookUrl ? "#16A34A" : "var(--text-label-dim)", fontFamily: MONO }}>{webhookUrl ? "Active" : "Not configured"}</span>
                </div>
              </div>

              {/* Endpoint URL */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Endpoint URL</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input type="url" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://your-app.com/webhooks" style={{ flex: 1, padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--btn-secondary-bg)", border: "1px solid var(--border-input-glass)", borderRadius: 8, outline: "none", color: "var(--text-heading)" }} />
                  <button onClick={handleSaveWebhook} disabled={webhookSaving || !webhookUrl.startsWith("https://")} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-body-sm)", padding: "8px 16px", borderRadius: 8, background: webhookSaved ? "rgba(22,163,74,0.1)" : "rgba(246,130,31,0.1)", border: webhookSaved ? "1px solid rgba(22,163,74,0.2)" : "1px solid rgba(246,130,31,0.25)", color: webhookSaved ? "#16A34A" : "#F6821F", fontWeight: 500, cursor: "pointer" }}>{webhookSaving ? "Saving..." : webhookSaved ? "Saved ✓" : "Save"}</button>
                </div>
              </div>

              {/* Events */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Events to send</div>
                <div style={{ background: "var(--bg-subtle-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 8, padding: "4px 14px" }}>
                  {WEBHOOK_EVENTS.map((ev, i) => {
                    const checked = webhookEvents.has(ev.id);
                    return (
                      <div key={ev.id} onClick={() => { const n = new Set(webhookEvents); if (n.has(ev.id)) n.delete(ev.id); else n.add(ev.id); setWebhookEvents(n); }} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 0", borderBottom: i < WEBHOOK_EVENTS.length - 1 ? "1px solid var(--border-divider)" : "none", cursor: "pointer" }}>
                        <div style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, marginTop: 1, display: "flex", alignItems: "center", justifyContent: "center", ...(checked ? { background: "rgba(246,130,31,0.12)", border: "1px solid rgba(246,130,31,0.4)" } : { border: "1px solid var(--border-input-glass)", background: "transparent" }) }}>
                          {checked && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#F6821F" strokeWidth="3.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>}
                        </div>
                        <div>
                          <div style={{ fontSize: "var(--text-body-sm)", fontFamily: MONO, color: checked ? "var(--text-heading)" : "var(--text-secondary)" }}>{ev.label}</div>
                          <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", marginTop: 2 }}>{ev.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Signing secret */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Signing secret</div>
                <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", marginBottom: 8 }}>Verify requests come from AgentGard by checking the X-AgentGard-Signature header.</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <div style={{ flex: 1, fontFamily: MONO, fontSize: "var(--text-meta)", color: "var(--text-secondary)", padding: "10px 14px", background: "var(--btn-secondary-bg)", borderRadius: 8, border: "1px solid var(--border-strong-glass)" }}>
                    {revealSecret && webhookSecret ? webhookSecret : webhook?.secretPreview ?? `whsec_${"•".repeat(24)}`}
                  </div>
                  <button onClick={() => setRevealSecret(!revealSecret)} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-body-sm)", padding: "8px 16px", borderRadius: 8, background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: "var(--text-secondary)", cursor: "pointer", flexShrink: 0, fontWeight: 500 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    {revealSecret ? "Hide" : "Reveal"}
                  </button>
                  <button onClick={async () => { await navigator.clipboard.writeText(webhookSecret ?? webhook?.secretPreview ?? ""); setCopiedSecret(true); setTimeout(() => setCopiedSecret(false), 2000); }} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-body-sm)", padding: "8px 16px", borderRadius: 8, background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: copiedSecret ? "#16A34A" : "var(--text-secondary)", cursor: "pointer", flexShrink: 0, fontWeight: 500 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                    {copiedSecret ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Divider */}
              <div style={{ height: 1, background: "var(--divider-line)", marginBottom: 16 }} />

              {/* Test result banner */}
              {testResult && testStatus === "success" && (
                <div style={{ background: "rgba(22,163,74,0.08)", border: "1px solid rgba(22,163,74,0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}><polyline points="20 6 9 17 4 12" /></svg>
                  <div>
                    <div style={{ fontSize: "var(--text-body-sm)", color: "#16A34A", fontWeight: 500, marginBottom: 2 }}>Test payload delivered successfully</div>
                    <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", fontFamily: MONO }}>POST {testResult.url} &middot; {testResult.statusCode} OK &middot; {testResult.latencyMs}ms</div>
                  </div>
                </div>
              )}
              {testResult && testStatus === "error" && (
                <div style={{ background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: 8, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  <div>
                    <div style={{ fontSize: "var(--text-body-sm)", color: "#DC2626", fontWeight: 500, marginBottom: 2 }}>Test failed</div>
                    <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", fontFamily: MONO }}>{testResult.error ?? `${testResult.statusCode} · ${testResult.latencyMs}ms`}</div>
                  </div>
                </div>
              )}

              {/* Test webhook */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-heading)", fontWeight: 500, marginBottom: 2 }}>Test webhook</div>
                  <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Send a test payload to verify your endpoint is working.</div>
                </div>
                <button
                  disabled={testStatus === "loading" || !webhookUrl}
                  onClick={async () => {
                    setTestStatus("loading"); setTestResult(null);
                    try {
                      const res = await fetch("/api/webhooks/test", { method: "POST" });
                      const data = await res.json();
                      if (data.data?.success) {
                        setTestStatus("success");
                        setTestResult({ statusCode: data.data.statusCode, latencyMs: data.data.latencyMs, url: webhookUrl });
                      } else {
                        setTestStatus("error");
                        setTestResult({ statusCode: data.data?.statusCode, latencyMs: data.data?.latencyMs, error: data.data?.error ?? data.error?.message });
                      }
                    } catch {
                      setTestStatus("error"); setTestResult({ error: "Connection timeout" });
                    }
                    setTimeout(() => setTestStatus("idle"), 5000);
                  }}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-body-sm)", padding: "8px 16px", borderRadius: 8, fontWeight: 500, cursor: testStatus === "loading" || !webhookUrl ? "not-allowed" : "pointer", flexShrink: 0, marginLeft: 24,
                    ...(testStatus === "success"
                      ? { background: "rgba(22,163,74,0.08)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }
                      : testStatus === "error"
                        ? { background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                        : { background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", color: "var(--text-secondary)" }),
                  }}
                >
                  {testStatus === "loading" ? (
                    <>Sending...</>
                  ) : testStatus === "success" ? (
                    <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>Delivered &#10003;</>
                  ) : testStatus === "error" ? (
                    <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>Failed</>
                  ) : (
                    <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3" /></svg>Send test</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════ ACCOUNT TAB ════════════════════ */}
      {tab === "account" && (
        <div>
          {/* Account info */}
          <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, marginBottom: 12, boxShadow: "var(--shadow-card)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div style={{ flex: 1 }}>
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Account name</div>
                  {editingName ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") handleSaveName(); }} autoFocus style={{ padding: "6px 10px", fontSize: "var(--text-body)", background: "var(--btn-secondary-bg)", border: "1px solid rgba(246,130,31,0.3)", borderRadius: 6, outline: "none", color: "var(--text-heading)", width: 220 }} />
                      <button onClick={handleSaveName} style={{ fontSize: "var(--text-meta)", color: "#F6821F", background: "rgba(246,130,31,0.08)", border: "1px solid rgba(246,130,31,0.2)", padding: "6px 14px", borderRadius: 6, cursor: "pointer" }}>Save</button>
                      <button onClick={() => { setEditingName(false); setDisplayName(initialDisplayName); }} style={{ fontSize: "var(--text-meta)", color: "var(--text-secondary)", background: "var(--btn-ghost-bg)", border: "1px solid var(--border-strong-glass)", borderRadius: 6, padding: "6px 14px", cursor: "pointer" }}>Cancel</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ fontSize: "var(--text-body)", color: "var(--text-heading)" }}>{displayName || "Not set"}</div>
                      <button onClick={() => setEditingName(true)} style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)", background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", padding: "5px 12px", borderRadius: 6, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                        {nameSaved ? "Saved" : "Edit"}
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Associated email</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: "var(--text-body)", color: "var(--text-label-dim)" }}>{email}</div>
                    <span style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", background: "var(--btn-secondary-bg)", border: "1px solid var(--border-card-glass)", padding: "1px 7px", borderRadius: 4 }}>Managed by Clerk</span>
                  </div>
                </div>
              </div>
              <div style={{ textAlign: "right", minWidth: 180 }}>
                <div style={{ fontSize: "var(--text-label)", color: "var(--text-label-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6, textAlign: "right" }}>Current Plan</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end", marginBottom: 6 }}>
                  <span style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: plan === "FREE" ? "var(--text-heading)" : "#F6821F", fontFamily: "var(--font-display)" }}>{planDisplay}</span>
                  <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)", fontFamily: MONO }}>{scansUsed.toLocaleString()} / {scansLimit.toLocaleString()}</span>
                </div>
                {plan === "FREE" && (
                  <a href="/dashboard/billing" style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--text-meta)", color: "#F6821F", border: "1px solid rgba(246,130,31,0.3)", padding: "6px 14px", borderRadius: 8, background: "rgba(246,130,31,0.08)", textDecoration: "none" }}>Upgrade &rarr;</a>
                )}
              </div>
            </div>
          </div>

          {/* Email usage alerts */}
          <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, marginBottom: 12, boxShadow: "var(--shadow-card)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
              <div>
                <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)", marginBottom: 4 }}>Email usage alerts</div>
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", maxWidth: 480, lineHeight: 1.5 }}>Get an email when your monthly scan usage reaches a threshold you set.</div>
              </div>
              <Toggle on={usageAlerts} onChange={() => { const v = !usageAlerts; setUsageAlerts(v); patchNotif({ usageAlerts: v }); }} />
            </div>
            <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-secondary)" }}>Alert me when usage reaches</span>
              <div style={{ display: "flex", alignItems: "center", background: "var(--btn-secondary-bg)", border: "1px solid var(--border-input-glass)", borderRadius: 8, overflow: "hidden" }}>
                <input type="text" value={usageThreshold} onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!isNaN(v) && v >= 1 && v <= 100) {
                    setUsageThreshold(v);
                    clearTimeout(thresholdTimer.current);
                    thresholdTimer.current = setTimeout(() => patchNotif({ usageThreshold: v }), 500);
                  }
                }} style={{ width: 48, background: "transparent", border: "none", color: "var(--text-heading)", fontSize: "var(--text-body)", fontFamily: MONO, textAlign: "center", outline: "none", padding: "7px 4px" }} />
                <div style={{ padding: "7px 12px", borderLeft: "1px solid var(--border-input-glass)", fontSize: "var(--text-body-sm)", color: "var(--text-secondary)" }}>%</div>
              </div>
              <span style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)" }}>of my monthly limit</span>
            </div>
          </div>

          {/* Threat detection alerts */}
          <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, marginBottom: 12, boxShadow: "var(--shadow-card)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)", marginBottom: 4 }}>Threat detection alerts</div>
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", maxWidth: 480, lineHeight: 1.5 }}>Get an email when AgentGard flags a prompt injection or other threat on your agent.</div>
                {threatAlerts && (
                  <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Frequency:</div>
                    <select value={threatFreq} onChange={(e) => { setThreatFreq(e.target.value); patchNotif({ threatAlertFrequency: e.target.value }); }} style={{ background: "var(--btn-secondary-bg)", border: "1px solid var(--border-input-glass)", color: "var(--text-secondary)", fontSize: "var(--text-meta)", padding: "4px 10px", borderRadius: 6, outline: "none" }}>
                      <option value="immediate">Every threat</option>
                      <option value="daily">Daily digest</option>
                      <option value="weekly">Weekly digest</option>
                    </select>
                  </div>
                )}
              </div>
              <Toggle on={threatAlerts} onChange={() => { const v = !threatAlerts; setThreatAlerts(v); patchNotif({ threatAlerts: v }); }} />
            </div>
          </div>

          {/* Marketing */}
          <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, marginBottom: 12, boxShadow: "var(--shadow-card)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)", marginBottom: 4 }}>Marketing communications</div>
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", maxWidth: 480, lineHeight: 1.5 }}>Product updates, new features, and security tips. You can unsubscribe at any time.</div>
              </div>
              <Toggle on={marketingEmails} onChange={() => { const v = !marketingEmails; setMarketingEmails(v); patchNotif({ marketingEmails: v }); }} />
            </div>
          </div>

          {/* Danger zone */}
          <div style={{ background: "rgba(220,38,38,0.04)", border: "1px solid rgba(220,38,38,0.15)", borderRadius: 12, padding: 24, boxShadow: "var(--shadow-card)" }}>
            <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "#DC2626", marginBottom: 4 }}>Danger zone</div>
            <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 20, lineHeight: 1.5 }}>These actions are irreversible. Please be certain before proceeding.</div>
            <div style={{ height: 1, background: "var(--divider-line)", marginBottom: 16 }} />

            {/* Revoke all */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-heading)", fontWeight: 500, marginBottom: 2 }}>Revoke all API keys</div>
                <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Immediately invalidates all active API keys. Your agents will stop working until you create new keys.</div>
              </div>
              <button onClick={() => setShowRevokeAll(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-body-sm)", padding: "8px 16px", borderRadius: 8, background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)", color: "#F59E0B", fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap", marginLeft: 24 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                Revoke all keys
              </button>
            </div>

            <div style={{ height: 1, background: "var(--divider-line)", marginBottom: 16 }} />

            {/* Delete account */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-heading)", fontWeight: 500, marginBottom: 2 }}>Delete account</div>
                <div style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Permanently deletes your account, all API keys, and all scan history. Cannot be undone.</div>
              </div>
              <button onClick={() => setShowDeleteAccount(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--text-body-sm)", padding: "8px 16px", borderRadius: 8, background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626", fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap", marginLeft: 24 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>
                Delete account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════ MODALS ════════════════════ */}

      {/* Create Key */}
      {showCreateModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }} onClick={() => !createdKeyRaw && handleCloseCreateModal()}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg-page-solid)", border: "1px solid var(--border-strong-glass)", borderRadius: 16, padding: 32, width: 440, boxShadow: "var(--shadow-modal)" }}>
            {!createdKeyRaw ? (
              <>
                <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-heading)", fontFamily: "var(--font-display)", marginBottom: 24 }}>Create API Key</h3>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)", display: "block", marginBottom: 6 }}>Name</label>
                  <input type="text" value={newKeyName} onChange={(e) => setNewKeyName(e.target.value)} placeholder="e.g. production, staging" style={{ width: "100%", padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", borderRadius: 8, outline: "none", color: "var(--text-heading)", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)", display: "block", marginBottom: 6 }}>Environment</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    {(["LIVE", "TEST"] as const).map((env) => (
                      <button key={env} onClick={() => setNewKeyEnv(env)} style={{ flex: 1, padding: "10px 0", fontSize: "var(--text-meta)", fontWeight: 600, border: `1px solid ${newKeyEnv === env ? "rgba(246,130,31,0.3)" : "var(--border-strong-glass)"}`, borderRadius: 8, background: newKeyEnv === env ? "rgba(246,130,31,0.1)" : "var(--btn-secondary-bg)", color: newKeyEnv === env ? "#F6821F" : "var(--text-label-dim)", cursor: "pointer" }}>{env}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button onClick={handleCloseCreateModal} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border-strong-glass)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Cancel</button>
                  <button onClick={handleCreateKey} disabled={!newKeyName.trim()} style={{ fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8, background: newKeyName.trim() ? "#F6821F" : "var(--btn-secondary-bg)", color: newKeyName.trim() ? "#fff" : "var(--text-label-dim)", cursor: newKeyName.trim() ? "pointer" : "not-allowed" }}>Create Key</button>
                </div>
              </>
            ) : (
              <>
                <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "var(--text-heading)", fontFamily: "var(--font-display)", marginBottom: 8 }}>Key Created</h3>
                <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 16 }}>Copy this key now. You won&apos;t see it again.</p>
                <div style={{ background: "var(--btn-secondary-bg)", border: "1px solid var(--border-strong-glass)", borderRadius: 10, padding: "14px 18px", fontFamily: MONO, fontSize: "var(--text-body-sm)", color: "var(--text-heading)", wordBreak: "break-all", marginBottom: 20 }}>{createdKeyRaw}</div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button onClick={async () => { await navigator.clipboard.writeText(createdKeyRaw); setCopiedKey("new"); setTimeout(() => setCopiedKey(null), 2000); }} style={{ fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8, background: copiedKey === "new" ? "#16A34A" : "#F6821F", color: "#fff", cursor: "pointer" }}>{copiedKey === "new" ? "Copied!" : "Copy Key"}</button>
                  <button onClick={handleCloseCreateModal} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border-strong-glass)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Done</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Key */}
      {deleteTarget && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }} onClick={() => { setDeleteTarget(null); setDeleteConfirmName(""); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg-page-solid)", border: "1px solid var(--border-strong-glass)", borderRadius: 16, padding: 32, width: 420, boxShadow: "var(--shadow-modal)" }}>
            <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "#DC2626", fontFamily: "var(--font-display)", marginBottom: 8 }}>Delete API Key</h3>
            <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 16 }}>Type <strong style={{ color: "var(--text-heading)" }}>{deleteTarget.name}</strong> to confirm.</p>
            <input type="text" value={deleteConfirmName} onChange={(e) => setDeleteConfirmName(e.target.value)} placeholder={deleteTarget.name} style={{ width: "100%", padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--btn-secondary-bg)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: 8, outline: "none", color: "var(--text-heading)", marginBottom: 20, boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => { setDeleteTarget(null); setDeleteConfirmName(""); }} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border-strong-glass)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Cancel</button>
              <button onClick={handleDeleteKey} disabled={deleteConfirmName !== deleteTarget.name} style={{ fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8, background: deleteConfirmName === deleteTarget.name ? "#DC2626" : "var(--btn-secondary-bg)", color: deleteConfirmName === deleteTarget.name ? "#fff" : "var(--text-label-dim)", cursor: deleteConfirmName === deleteTarget.name ? "pointer" : "not-allowed" }}>Delete Key</button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke All Keys */}
      {showRevokeAll && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }} onClick={() => { setShowRevokeAll(false); setRevokeConfirm(""); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg-page-solid)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 16, padding: 32, width: 420, boxShadow: "var(--shadow-modal)" }}>
            <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "#F59E0B", fontFamily: "var(--font-display)", marginBottom: 8 }}>Revoke All API Keys</h3>
            <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 16 }}>This will immediately invalidate all {apiKeys.length} active API key{apiKeys.length !== 1 ? "s" : ""}. Type <strong style={{ color: "#F59E0B" }}>REVOKE</strong> to confirm.</p>
            <input type="text" value={revokeConfirm} onChange={(e) => setRevokeConfirm(e.target.value)} placeholder="REVOKE" style={{ width: "100%", padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--btn-secondary-bg)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 8, outline: "none", color: "var(--text-heading)", marginBottom: 20, boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => { setShowRevokeAll(false); setRevokeConfirm(""); }} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border-strong-glass)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Cancel</button>
              <button onClick={handleRevokeAll} disabled={revokeConfirm !== "REVOKE"} style={{ fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8, background: revokeConfirm === "REVOKE" ? "#F59E0B" : "var(--btn-secondary-bg)", color: revokeConfirm === "REVOKE" ? "#fff" : "var(--text-label-dim)", cursor: revokeConfirm === "REVOKE" ? "pointer" : "not-allowed" }}>Revoke All Keys</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account */}
      {showDeleteAccount && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }} onClick={() => { setShowDeleteAccount(false); setDeleteConfirmText(""); }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--bg-page-solid)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: 16, padding: 32, width: 440, boxShadow: "var(--shadow-modal)" }}>
            <h3 style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "#DC2626", fontFamily: "var(--font-display)", marginBottom: 8 }}>Delete Account</h3>
            <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 16 }}>This will permanently delete your account, all API keys, and all scan history. This cannot be undone.</p>
            <p style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", marginBottom: 12 }}>Type <strong style={{ color: "#DC2626" }}>DELETE</strong> to confirm.</p>
            <input type="text" value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" style={{ width: "100%", padding: "10px 14px", fontSize: "var(--text-body-sm)", background: "var(--btn-secondary-bg)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: 8, outline: "none", color: "var(--text-heading)", marginBottom: 20, boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => { setShowDeleteAccount(false); setDeleteConfirmText(""); }} style={{ fontSize: "var(--text-body-sm)", padding: "10px 20px", border: "1px solid var(--border-strong-glass)", borderRadius: 8, background: "var(--btn-ghost-bg)", color: "var(--text-secondary)", cursor: "pointer" }}>Cancel</button>
              <button onClick={handleDeleteAccount} disabled={deleteConfirmText !== "DELETE" || deleting} style={{ fontSize: "var(--text-body-sm)", fontWeight: 600, padding: "10px 20px", border: "none", borderRadius: 8, background: deleteConfirmText === "DELETE" ? "#DC2626" : "var(--btn-secondary-bg)", color: deleteConfirmText === "DELETE" ? "#fff" : "var(--text-label-dim)", cursor: deleteConfirmText === "DELETE" ? "pointer" : "not-allowed" }}>{deleting ? "Deleting..." : "Delete Account"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
