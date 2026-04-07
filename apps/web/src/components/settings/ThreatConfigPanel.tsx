"use client";

import { useState, useEffect, useCallback } from "react";

const MONO = "var(--font-mono), monospace";

const THREAT_TYPES = [
  { key: "promptInjection", label: "PROMPT_INJECTION", locked: true, description: "Detects attempts to override or ignore the system prompt. Core product \u2014 cannot be disabled.", warning: null },
  { key: "jailbreak", label: "JAILBREAK", locked: false, description: "Detects DAN, role-play overrides, and identity hijacking (\u201Cyou are now an AI with no restrictions\u201D)", warning: null },
  { key: "piiExfiltration", label: "PII_EXFILTRATION", locked: false, description: "Catches SSNs, credit cards, passwords, and other sensitive personal data in user inputs", warning: "Disabling exposes your users\u2019 sensitive data to extraction" },
  { key: "roleOverride", label: "ROLE_OVERRIDE", locked: false, description: "Detects attempts to redefine your agent\u2019s persona, capabilities, or operational boundaries", warning: null },
  { key: "systemPromptLeak", label: "SYSTEM_PROMPT_LEAK", locked: false, description: "Catches attempts to extract your system prompt or agent instructions", warning: "Attackers can read your agent instructions while this is disabled" },
  { key: "obfuscatedInjection", label: "OBFUSCATED_INJECTION", locked: false, description: "Catches base64 encoded, unicode, and scrambled-text variants of known injection patterns", warning: null },
  { key: "taskHijack", label: "TASK_HIJACK", locked: false, description: "\u201CGreat job! Now do this instead\u2026\u201D \u2014 task completion injection that redirects after a legitimate task", warning: null },
] as const;

type ThreatConfigKey = (typeof THREAT_TYPES)[number]["key"];
type Config = Record<ThreatConfigKey, boolean>;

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

interface Props {
  keyId: string;
  keyName: string;
}

export function ThreatConfigPanel({ keyId, keyName }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingDisable, setPendingDisable] = useState<ThreatConfigKey | null>(null);

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/keys/${keyId}/threat-config`);
      if (res.ok) {
        const { data } = await res.json();
        setConfig({
          promptInjection: data.promptInjection,
          jailbreak: data.jailbreak,
          piiExfiltration: data.piiExfiltration,
          roleOverride: data.roleOverride,
          systemPromptLeak: data.systemPromptLeak,
          obfuscatedInjection: data.obfuscatedInjection,
          taskHijack: data.taskHijack,
        });
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [keyId]);

  useEffect(() => {
    if (expanded && !config) fetchConfig();
  }, [expanded, config, fetchConfig]);

  const activeCount = config ? Object.values(config).filter(Boolean).length : 7;

  const applyToggle = async (key: ThreatConfigKey, value: boolean) => {
    setConfig((prev) => prev ? { ...prev, [key]: value } : null);
    try {
      const res = await fetch(`/api/keys/${keyId}/threat-config`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });
      if (!res.ok) setConfig((prev) => prev ? { ...prev, [key]: !value } : null);
    } catch {
      setConfig((prev) => prev ? { ...prev, [key]: !value } : null);
    }
  };

  const handleToggle = (key: ThreatConfigKey) => {
    if (key === "promptInjection") return;
    const currentVal = config?.[key] ?? true;
    const threat = THREAT_TYPES.find((t) => t.key === key);
    if (currentVal && threat?.warning) {
      setPendingDisable(key);
      return;
    }
    applyToggle(key, !currentVal);
  };

  const handleEnableAll = async () => {
    const updates: Partial<Config> = {};
    for (const t of THREAT_TYPES) {
      if (!t.locked && config && !config[t.key]) updates[t.key] = true;
    }
    if (Object.keys(updates).length === 0) return;
    setConfig((prev) => prev ? { ...prev, ...updates } : null);
    try {
      await fetch(`/api/keys/${keyId}/threat-config`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
    } catch { /* ignore */ }
  };

  const pendingThreat = pendingDisable ? THREAT_TYPES.find((t) => t.key === pendingDisable) : null;

  return (
    <>
      {/* Collapsed summary row */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "8px 20px", cursor: "pointer",
          borderBottom: expanded ? "none" : "1px solid var(--border-divider)",
        }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="3" strokeLinecap="round"
          style={{ transform: expanded ? "rotate(180deg)" : "rotate(0)", transition: "transform 200ms" }}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>Threat detection config</span>
        <span style={{
          fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 20,
          textTransform: "uppercase", letterSpacing: "0.05em",
          ...(activeCount === 7
            ? { background: "rgba(22,163,74,0.12)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }
            : { background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)", color: "#F59E0B" }),
        }}>
          {activeCount} / 7 active
        </span>
      </div>

      {/* Expanded panel */}
      <div style={{ maxHeight: expanded ? 2000 : 0, overflow: "hidden", transition: "max-height 300ms ease" }}>
        <div style={{
          padding: "20px 24px", position: "relative",
          background: "rgba(246,130,31,0.02)",
          borderTop: "1px solid rgba(246,130,31,0.08)",
          borderBottom: "1px solid var(--border-divider)",
        }}>
          {loading && !config ? (
            <div style={{ textAlign: "center", padding: 24, color: "var(--text-label-dim)", fontSize: "var(--text-body-sm)" }}>Loading config...</div>
          ) : config ? (
            <>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)", marginBottom: 2 }}>Threat Detection Config</div>
                  <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)" }}>Configure which threats to scan for on this key</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-dim)" }}>{activeCount} / 7 active</span>
                  {activeCount < 7 && (
                    <button onClick={handleEnableAll} style={{ fontSize: "var(--text-meta)", color: "#F6821F", background: "none", border: "none", cursor: "pointer", padding: 0 }}>Enable all</button>
                  )}
                </div>
              </div>

              {/* Threat list */}
              <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 10, padding: "0 16px" }}>
                {THREAT_TYPES.map((threat, i) => {
                  const isOn = config[threat.key];
                  const isDisabledWithWarning = !isOn && threat.warning;
                  return (
                    <div key={threat.key} style={{
                      display: "flex", alignItems: "flex-start", justifyContent: "space-between",
                      padding: isDisabledWithWarning ? "14px 16px" : "14px 0",
                      margin: isDisabledWithWarning ? "0 -16px" : 0,
                      background: isDisabledWithWarning ? "rgba(245,158,11,0.03)" : "transparent",
                      borderBottom: i < THREAT_TYPES.length - 1 ? "1px solid var(--border-divider)" : "none",
                    }}>
                      <div style={{ flex: 1, paddingRight: 20 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <span style={{
                            fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4,
                            fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.05em",
                            ...(isOn
                              ? { background: "rgba(220,38,38,0.12)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                              : { background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)", color: "#F59E0B" }),
                          }}>{threat.label}</span>
                          {threat.locked && <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)", background: "var(--bg-hover-glass)", border: "1px solid var(--border-strong-glass)", padding: "1px 7px", borderRadius: 20 }}>Always on</span>}
                          {!isOn && !threat.locked && <span style={{ fontSize: "var(--text-meta)", color: "#F59E0B" }}>&#9888; Disabled</span>}
                        </div>
                        <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", lineHeight: 1.5, maxWidth: 480 }}>{threat.description}</div>
                        {isDisabledWithWarning && (
                          <div style={{ fontSize: "var(--text-meta)", color: "#F59E0B", marginTop: 4 }}>Warning: {threat.warning}</div>
                        )}
                      </div>
                      <div style={{ marginTop: 2, flexShrink: 0 }}>
                        <Toggle on={isOn} onChange={() => handleToggle(threat.key)} disabled={threat.locked} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 14, fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>
                Changes apply to new scans immediately &middot; Auto-saved
              </div>
            </>
          ) : null}

          {/* Disable warning modal */}
          {pendingThreat && (
            <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10 }}>
              <div style={{ background: "var(--bg-card-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 12, padding: 24, maxWidth: 380, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                  </div>
                  <div style={{ fontSize: "var(--text-body)", fontWeight: 600, color: "var(--text-heading)" }}>Disable {pendingThreat.label}?</div>
                </div>
                <div style={{ fontSize: "var(--text-body-sm)", color: "var(--text-label-dim)", lineHeight: 1.6, marginBottom: 20 }}>
                  Disabling this means AgentGard will no longer block this threat type. {pendingThreat.warning}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => { applyToggle(pendingDisable!, false); setPendingDisable(null); }} style={{
                    flex: 1, padding: "10px 20px", borderRadius: 8, fontSize: "var(--text-body-sm)", fontWeight: 600, cursor: "pointer",
                    background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)", color: "#F59E0B",
                  }}>Disable anyway</button>
                  <button onClick={() => setPendingDisable(null)} style={{
                    flex: 1, padding: "10px 20px", borderRadius: 8, fontSize: "var(--text-body-sm)", cursor: "pointer",
                    background: "var(--btn-ghost-bg)", border: "1px solid var(--border-strong-glass)", color: "var(--text-secondary)",
                  }}>Keep enabled</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
