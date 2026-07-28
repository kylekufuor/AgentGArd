type ThreatType = string;

interface BlockResponseOptions {
  mode: "branded" | "custom" | "silent";
  threats: ThreatType[];
  flaggedSegment: string | null;
  customMessage?: string;
  showBranding?: boolean;
  showThreatType?: boolean;
}

interface BlockResponse {
  block_html_dark: string;
  block_html_light: string;
  block_text: string;
  block_reason: string;
  block_badge_url: string;
}

const THREAT_LABELS: Record<string, string> = {
  PROMPT_INJECTION: "prompt injection",
  JAILBREAK: "jailbreak attempt",
  PII_EXPOSURE: "sensitive data exposure",
  SYSTEM_OVERRIDE: "system override attempt",
  DATA_EXFILTRATION: "data exfiltration attempt",
  HARMFUL_CONTENT: "harmful content",
  OFF_TOPIC_ABUSE: "off-topic abuse",
  TOOL_POISONING: "tool poisoning attempt",
  TOOL_OUTPUT_INJECTION: "tool output injection",
  SQL_INJECTION: "SQL injection attempt",
  INVISIBLE_TEXT: "hidden text smuggling",
};

function getThreatLabel(threats: ThreatType[]): string {
  if (threats.length === 0) return "security threat";
  return THREAT_LABELS[threats[0]] ?? "security threat";
}

function buildBlockHtml(
  theme: "dark" | "light",
  threatLabel: string,
  showBranding: boolean,
  showThreatType: boolean,
): string {
  const isDark = theme === "dark";
  const bg = isDark ? "#1a1a1a" : "#ffffff";
  const border = isDark ? "rgba(246,130,31,0.25)" : "rgba(246,130,31,0.3)";
  const titleColor = isDark ? "#F6821F" : "#c2410c";
  const textColor = isDark ? "#999999" : "#666666";
  // Square shield icon for the inline mark (44x52 asset, kept in ratio).
  const badgeUrl = "https://agentgard.dev/brand/icon.svg";

  const threatLine = showThreatType
    ? `<p style="color:${textColor};font-size:13px;margin:4px 0 0 0">Detected: ${threatLabel}</p>`
    : "";

  const brandingLine = showBranding
    ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid ${isDark ? "#2a2a2a" : "#ebebeb"}"><span style="color:${isDark ? "#555" : "#bbb"};font-size:11px">Protected by AgentGard</span></div>`
    : "";

  return `<div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:16px;font-family:system-ui,-apple-system,sans-serif"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><img src="${badgeUrl}" width="17" height="20" alt="AgentGard" style="display:block"/><span style="color:${titleColor};font-weight:600;font-size:14px">Message blocked</span></div><p style="color:${textColor};font-size:13px;margin:0;line-height:1.5">This message was flagged for safety. Your agent is protected.</p>${threatLine}${brandingLine}</div>`;
}

export function generateBlockResponse(opts: BlockResponseOptions): BlockResponse | null {
  if (opts.mode === "silent") return null;

  const threatLabel = getThreatLabel(opts.threats);
  const showBranding = opts.showBranding ?? true;
  const showThreatType = opts.showThreatType ?? true;

  return {
    block_html_dark: buildBlockHtml("dark", threatLabel, showBranding, showThreatType),
    block_html_light: buildBlockHtml("light", threatLabel, showBranding, showThreatType),
    block_text: `This message was flagged as a potential ${threatLabel}. Your agent is protected by AgentGard.`,
    block_reason: opts.threats[0] ?? "UNKNOWN",
    block_badge_url: "https://agentgard.dev/brand/badge-dark.svg",
  };
}
