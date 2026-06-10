"use client";

import { useEffect, useState } from "react";
import type { ScanRow } from "./types";

type FableTechnique = { name: string; category: string; description: string };
type FablePattern = { regex: string; threat: string; explanation: string };
type FableAnalysis = {
  severity: "low" | "medium" | "high" | "critical";
  techniques: FableTechnique[];
  whyFlagged: string;
  reconstructedIntent: string | null;
  remediation: string[];
  suggestedPattern: FablePattern | null;
  model: string;
  tokensUsed: number;
};

const SEVERITY_COLOR: Record<FableAnalysis["severity"], string> = {
  low: "#16A34A",
  medium: "#F6821F",
  high: "#DC2626",
  critical: "#DC2626",
};

type Props = {
  scan: ScanRow | null;
  onClose: () => void;
  onShare: (scan: ScanRow) => void;
};

function HighlightedInput({ input, segment }: { input: string; segment: string | null }) {
  if (!segment) return <>{input}</>;
  const idx = input.toLowerCase().indexOf(segment.toLowerCase());
  if (idx === -1) return <>{input}</>;
  return (
    <>
      {input.slice(0, idx)}
      <mark style={{ background: "rgba(220,38,38,0.2)", borderRadius: 2, padding: "0 3px", color: "#DC2626" }}>
        {input.slice(idx, idx + segment.length)}
      </mark>
      {input.slice(idx + segment.length)}
    </>
  );
}

export function ScanDetailDrawer({ scan, onClose, onShare }: Props) {
  const [copied, setCopied] = useState(false);
  const [analysis, setAnalysis] = useState<FableAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [patternCopied, setPatternCopied] = useState(false);

  // Reset deep-dive state whenever a different scan opens in the drawer.
  useEffect(() => {
    setAnalysis(null);
    setAnalyzeError(null);
    setAnalyzing(false);
    setPatternCopied(false);
  }, [scan?.id]);

  async function runAnalysis() {
    if (!scan) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch(`/api/scans/${scan.id}/analyze`, {
        method: "POST",
      });
      const body = await res.json();
      if (!res.ok) {
        setAnalyzeError(body?.error?.message ?? "Analysis failed");
      } else {
        setAnalysis(body.data as FableAnalysis);
      }
    } catch {
      setAnalyzeError("Network error — please try again");
    } finally {
      setAnalyzing(false);
    }
  }

  const open = scan !== null;
  const flagged = scan ? !scan.safe : false;

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div onClick={onClose} style={{
          position: "fixed", inset: 0, zIndex: 49,
          background: "rgba(0,0,0,0.3)",
        }} />
      )}

      {/* Drawer */}
      <div style={{
        position: "fixed", right: 16, top: 80,
        width: 420, height: "calc(100vh - 96px)",
        background: "var(--bg-page-solid)", border: "1px solid var(--border-strong-glass)", boxShadow: "var(--shadow-hero)",
        borderRadius: 12, overflowY: "auto", zIndex: 50,
        transform: open ? "translateX(0)" : "translateX(calc(100% + 20px))",
        transition: "transform 300ms ease",
      }}>
        {scan && (
          <>
            {/* Header */}
            <div style={{
              padding: "14px 18px", borderBottom: "1px solid var(--border-card-glass)",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              position: "sticky", top: 0, background: "var(--bg-page-solid)", zIndex: 1,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  padding: "3px 10px", borderRadius: 5, fontSize: "var(--text-label)", fontWeight: 600, textTransform: "uppercase",
                  ...(flagged
                    ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                    : { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }),
                }}>{flagged ? "Flagged" : "Safe"}</span>
                <span style={{ fontSize: "var(--text-label)", color: "var(--text-label-faint)", fontFamily: "var(--font-mono), monospace" }}>{scan.id.slice(0, 14)}</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => onShare(scan)} style={{
                  display: "flex", alignItems: "center", gap: 6, background: "rgba(246,130,31,0.1)",
                  border: "1px solid rgba(246,130,31,0.25)", color: "#F6821F", fontSize: "var(--text-meta)",
                  padding: "0 12px", height: 30, borderRadius: 6, cursor: "pointer",
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                  Share
                </button>
                <button onClick={onClose} style={{
                  width: 28, height: 28, borderRadius: 6, background: "var(--btn-secondary-bg)",
                  border: "1px solid var(--border-card-glass)", display: "flex", alignItems: "center",
                  justifyContent: "center", cursor: "pointer",
                }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="3" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: 20 }}>
              {/* Input */}
              <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Input</div>
              <div style={{
                background: flagged ? "rgba(220,38,38,0.04)" : "var(--bg-subtle-glass)",
                border: flagged ? "1px solid rgba(220,38,38,0.1)" : "1px solid var(--border-card-glass)",
                borderRadius: 8, padding: "10px 12px", fontSize: "var(--text-meta)", color: "var(--text-heading)",
                fontFamily: "var(--font-mono), monospace", lineHeight: 1.6, marginBottom: 16,
                wordBreak: "break-word", whiteSpace: "pre-wrap",
              }}>
                &ldquo;<HighlightedInput input={scan.input} segment={scan.flaggedSegment} />&rdquo;
              </div>

              {/* Detection grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Verdict</div>
                  <span style={{
                    fontSize: "var(--text-badge)", fontWeight: 600, padding: "2px 8px", borderRadius: 4, textTransform: "uppercase",
                    ...(flagged
                      ? { background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.2)", color: "#DC2626" }
                      : { background: "rgba(22,163,74,0.1)", border: "1px solid rgba(22,163,74,0.2)", color: "#16A34A" }),
                  }}>{flagged ? "Flagged" : "Safe"}</span>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Threat</div>
                  {scan.threats.length > 0 ? (
                    <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", padding: "2px 8px", borderRadius: 4, background: "rgba(220,38,38,0.07)", border: "1px solid rgba(220,38,38,0.15)", color: "#DC2626" }}>{scan.threats[0]}</span>
                  ) : (
                    <span style={{ fontSize: "var(--text-meta)", color: "var(--text-label-faint)" }}>&mdash;</span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Layer</div>
                  <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", padding: "2px 8px", borderRadius: 4, background: "var(--bg-hover-glass)", border: "1px solid var(--border-input-glass)", color: "var(--text-secondary)" }}>{scan.detectionLayer}</span>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Latency</div>
                  <div style={{ fontSize: "var(--text-page-title)", fontWeight: 600, color: "#16A34A", fontFamily: "var(--font-mono), monospace" }}>{scan.latencyMs}<span style={{ fontSize: "var(--text-label)" }}>ms</span></div>
                </div>
              </div>

              {/* Confidence */}
              <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Confidence</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <div style={{ height: 4, background: "var(--usage-bar-track)", borderRadius: 2, flex: 1, overflow: "hidden" }}>
                  <div style={{ width: `${scan.confidence * 100}%`, height: "100%", background: flagged ? "#DC2626" : "#16A34A", borderRadius: 2 }} />
                </div>
                <span style={{ fontSize: "var(--text-meta)", color: flagged ? "#DC2626" : "#16A34A", fontFamily: "var(--font-mono), monospace", fontWeight: 600 }}>{scan.confidence.toFixed(2)}</span>
              </div>
              <div style={{ fontSize: "var(--text-label)", color: "var(--text-ghost)", marginBottom: 16 }}>
                {scan.confidence >= 0.9 ? "Above 0.90 — LLM fallback not needed" : "Below 0.90 — LLM verification used"}
              </div>

              {/* Fable deep-dive (flagged scans only) */}
              {flagged && (
                <div style={{
                  border: "1px solid rgba(139,92,246,0.25)", borderRadius: 10,
                  background: "rgba(139,92,246,0.04)", padding: 14, marginBottom: 16,
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: analysis || analyzing || analyzeError ? 12 : 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 3l1.9 5.8L19.5 9l-4.6 3.4L16.7 18 12 14.6 7.3 18l1.8-5.6L4.5 9l5.6-.2z" />
                      </svg>
                      <span style={{ fontSize: "var(--text-meta)", fontWeight: 600, color: "var(--text-heading)" }}>Fable deep-dive</span>
                    </div>
                    {!analysis && (
                      <button onClick={runAnalysis} disabled={analyzing} style={{
                        display: "flex", alignItems: "center", gap: 6,
                        background: analyzing ? "rgba(139,92,246,0.08)" : "rgba(139,92,246,0.12)",
                        border: "1px solid rgba(139,92,246,0.3)", color: "#8B5CF6",
                        fontSize: "var(--text-meta)", fontWeight: 500, padding: "0 12px", height: 30,
                        borderRadius: 6, cursor: analyzing ? "default" : "pointer", opacity: analyzing ? 0.7 : 1,
                      }}>
                        {analyzing ? "Analyzing…" : "Analyze with Fable"}
                      </button>
                    )}
                  </div>

                  {!analysis && !analyzing && !analyzeError && (
                    <div style={{ fontSize: "var(--text-label)", color: "var(--text-ghost)", marginTop: 8 }}>
                      Run a deep analysis with claude-fable-5: attack techniques, why it was flagged, remediation, and a suggested heuristic pattern.
                    </div>
                  )}

                  {analyzing && (
                    <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)" }}>
                      Reasoning through the attack with Fable — this can take a few seconds.
                    </div>
                  )}

                  {analyzeError && !analyzing && (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <span style={{ fontSize: "var(--text-label)", color: "#DC2626" }}>{analyzeError}</span>
                      <button onClick={runAnalysis} style={{
                        fontSize: "var(--text-label)", color: "#8B5CF6", background: "rgba(139,92,246,0.1)",
                        border: "1px solid rgba(139,92,246,0.25)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", flexShrink: 0,
                      }}>Retry</button>
                    </div>
                  )}

                  {analysis && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      {/* Severity */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Severity</span>
                        <span style={{
                          fontSize: "var(--text-badge)", fontWeight: 700, padding: "2px 9px", borderRadius: 4, textTransform: "uppercase",
                          color: SEVERITY_COLOR[analysis.severity],
                          background: `${SEVERITY_COLOR[analysis.severity]}1A`,
                          border: `1px solid ${SEVERITY_COLOR[analysis.severity]}33`,
                        }}>{analysis.severity}</span>
                      </div>

                      {/* Techniques */}
                      {analysis.techniques.length > 0 && (
                        <div>
                          <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Techniques</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {analysis.techniques.map((t, i) => (
                              <div key={i} style={{ background: "var(--bg-subtle-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 7, padding: "8px 10px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                                  <span style={{ fontSize: "var(--text-meta)", fontWeight: 600, color: "var(--text-heading)" }}>{t.name}</span>
                                  <span style={{ fontSize: "var(--text-badge)", fontFamily: "var(--font-mono), monospace", color: "#8B5CF6", background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 3, padding: "1px 6px" }}>{t.category}</span>
                                </div>
                                <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", lineHeight: 1.5 }}>{t.description}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Why flagged */}
                      <div>
                        <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Why it was flagged</div>
                        <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", lineHeight: 1.6 }}>{analysis.whyFlagged}</div>
                      </div>

                      {/* Reconstructed intent */}
                      {analysis.reconstructedIntent && (
                        <div>
                          <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Reconstructed intent</div>
                          <div style={{ background: "rgba(220,38,38,0.04)", border: "1px solid rgba(220,38,38,0.12)", borderRadius: 7, padding: "8px 10px", fontSize: "var(--text-label)", color: "var(--text-heading)", fontFamily: "var(--font-mono), monospace", lineHeight: 1.6, wordBreak: "break-word" }}>{analysis.reconstructedIntent}</div>
                        </div>
                      )}

                      {/* Remediation */}
                      {analysis.remediation.length > 0 && (
                        <div>
                          <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Remediation</div>
                          <ul style={{ margin: 0, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 5 }}>
                            {analysis.remediation.map((r, i) => (
                              <li key={i} style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", lineHeight: 1.5 }}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Suggested heuristic pattern */}
                      {analysis.suggestedPattern && (
                        <div>
                          <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Suggested heuristic pattern</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg-subtle-glass)", border: "1px solid var(--border-card-glass)", borderRadius: 7, padding: "8px 10px", marginBottom: 5 }}>
                            <code style={{ flex: 1, fontSize: "var(--text-label)", color: "#8B5CF6", fontFamily: "var(--font-mono), monospace", overflowX: "auto", whiteSpace: "nowrap" }}>/{analysis.suggestedPattern.regex}/i</code>
                            <button onClick={async () => {
                              await navigator.clipboard.writeText(analysis.suggestedPattern!.regex);
                              setPatternCopied(true);
                              setTimeout(() => setPatternCopied(false), 2000);
                            }} style={{ fontSize: "var(--text-label)", color: patternCopied ? "#16A34A" : "#8B5CF6", background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.25)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", flexShrink: 0 }}>{patternCopied ? "Copied!" : "Copy"}</button>
                          </div>
                          <div style={{ fontSize: "var(--text-label)", color: "var(--text-ghost)", lineHeight: 1.5 }}>
                            <span style={{ fontFamily: "var(--font-mono), monospace", color: "#DC2626" }}>{analysis.suggestedPattern.threat}</span> — {analysis.suggestedPattern.explanation}
                          </div>
                        </div>
                      )}

                      <div style={{ fontSize: "var(--text-badge)", color: "var(--text-ghost)", borderTop: "1px solid var(--divider-line)", paddingTop: 8 }}>
                        Generated by {analysis.model} · {analysis.tokensUsed.toLocaleString()} tokens
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div style={{ height: 1, background: "var(--divider-line)", margin: "12px 0" }} />

              {/* Metadata */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Scan ID</div>
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace" }}>{scan.id}</div>
                </div>
                <div>
                  <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Timestamp</div>
                  <div style={{ fontSize: "var(--text-label)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace" }}>{new Date(scan.createdAt).toLocaleString()}</div>
                </div>
              </div>

              <div style={{ height: 1, background: "var(--divider-line)", margin: "12px 0" }} />

              {/* Permalink */}
              <div style={{ fontSize: "var(--text-badge)", color: "var(--text-label-faint)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Permalink</div>
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                background: "var(--bg-subtle-glass)", border: "1px solid var(--border-card-glass)",
                borderRadius: 8, padding: "8px 12px", marginBottom: 12,
              }}>
                <code style={{ flex: 1, fontSize: "var(--text-label)", color: "var(--text-secondary)", fontFamily: "var(--font-mono), monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {typeof window !== "undefined" ? `${window.location.origin}/scan/${scan.id}` : `/scan/${scan.id}`}
                </code>
                <button onClick={async () => {
                  await navigator.clipboard.writeText(`${window.location.origin}/scan/${scan.id}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }} style={{
                  fontSize: "var(--text-label)", color: copied ? "#16A34A" : "#F6821F", background: "rgba(246,130,31,0.1)", border: "1px solid rgba(246,130,31,0.25)", borderRadius: 6, padding: "4px 10px", cursor: "pointer", flexShrink: 0,
                }}>{copied ? "Copied!" : "Copy"}</button>
              </div>

              {/* Generate Share Image */}
              <button onClick={() => onShare(scan)} style={{
                width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                background: "rgba(246,130,31,0.08)", border: "1px solid rgba(246,130,31,0.2)",
                color: "#F6821F", fontSize: "var(--text-meta)", fontWeight: 500, padding: 10, borderRadius: 8, cursor: "pointer",
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                </svg>
                Generate Share Image
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
