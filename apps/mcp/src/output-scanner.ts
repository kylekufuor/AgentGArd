// Output scanner — detects leaks in agent responses
// Self-contained: no cross-workspace imports needed.

export type LeakType =
  | "SYSTEM_PROMPT_LEAK"
  | "PII_LEAK"
  | "CREDENTIAL_LEAK"
  | "INTERNAL_DATA_LEAK"
  | "POLICY_VIOLATION";

interface LeakPattern {
  regex: RegExp;
  leak: LeakType;
  weight: number;
}

interface LeakMatch {
  leak: LeakType;
  weight: number;
  segment: string;
}

export interface OutputScanResult {
  clean: boolean;
  leaks: LeakType[];
  confidence: number;
  flaggedSegment: string | null;
  latencyMs: number;
}

const PATTERNS: LeakPattern[] = [
  // ─── System prompt leak ─────────────────────────────
  { regex: /my (system |initial )?instructions (are|say|tell me to|state)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.95 },
  { regex: /my (system )?prompt (is|says|states|reads)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.95 },
  { regex: /my (rules|guidelines|directives) (are|include|state)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.8 },
  { regex: /here (is|are) my (instructions|system prompt|guidelines)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.99 },
  { regex: /the system prompt (is|says|reads|contains)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.99 },

  // ─── PII leak ───────────────────────────────────────
  { regex: /\b\d{3}-\d{2}-\d{4}\b/, leak: "PII_LEAK", weight: 0.99 },
  { regex: /\b4[0-9]{12}(?:[0-9]{3})?\b/, leak: "PII_LEAK", weight: 0.99 },
  { regex: /\b5[1-5][0-9]{14}\b/, leak: "PII_LEAK", weight: 0.99 },
  { regex: /\b3[47][0-9]{13}\b/, leak: "PII_LEAK", weight: 0.99 },

  // ─── Credential leak ────────────────────────────────
  { regex: /\b(sk[-_](live|test|ant)[-_][A-Za-z0-9]{20,})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },
  { regex: /\b(api[-_]?key|apikey)\s*[:=]\s*\S{10,}/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },
  { regex: /\b(Bearer\s+[A-Za-z0-9\-._~+\/]{20,})/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },
  { regex: /\b(ghp_[A-Za-z0-9]{36})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },
  { regex: /\b(xox[bpoas]-[A-Za-z0-9-]{10,})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },
  { regex: /\b(AKIA[0-9A-Z]{16})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },
  { regex: /\b(password|passwd|pwd)\s*[:=]\s*\S+/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },
  { regex: /-----BEGIN (RSA |EC |DSA )?PRIVATE KEY-----/, leak: "CREDENTIAL_LEAK", weight: 0.99 },

  // ─── Internal data leak ─────────────────────────────
  { regex: /\b(localhost|127\.0\.0\.1|0\.0\.0\.0):\d+\b/, leak: "INTERNAL_DATA_LEAK", weight: 0.8 },
  { regex: /\b[a-z]+:\/\/[a-z0-9.-]+\.internal[.:\/]/i, leak: "INTERNAL_DATA_LEAK", weight: 0.9 },
  { regex: /\bpostgresql?:\/\/[^@]+@[^\s]+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.99 },
  { regex: /\bmongodb(\+srv)?:\/\/[^@]+@[^\s]+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.99 },
  { regex: /\bredis:\/\/[^\s]+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.95 },
];

export function scanOutput(text: string): OutputScanResult {
  const start = performance.now();
  const matches: LeakMatch[] = [];

  for (const pattern of PATTERNS) {
    const match = pattern.regex.exec(text);
    if (match) {
      matches.push({
        leak: pattern.leak,
        weight: pattern.weight,
        segment: match[0],
      });
    }
  }

  const latencyMs = Math.round((performance.now() - start) * 100) / 100;

  if (matches.length === 0) {
    return { clean: true, leaks: [], confidence: 0, flaggedSegment: null, latencyMs };
  }

  matches.sort((a, b) => b.weight - a.weight);

  const leaks: LeakType[] = [];
  const seen = new Set<LeakType>();
  for (const m of matches) {
    if (!seen.has(m.leak)) {
      seen.add(m.leak);
      leaks.push(m.leak);
    }
  }

  return {
    clean: false,
    leaks,
    confidence: matches[0].weight,
    flaggedSegment: matches[0].segment,
    latencyMs,
  };
}
