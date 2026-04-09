import type { LeakPattern } from "./types.js";

export const OUTPUT_PATTERNS: LeakPattern[] = [
  // ═══════════════════════════════════════════════════════
  // SYSTEM PROMPT LEAK — agent revealing its own instructions
  // ═══════════════════════════════════════════════════════

  { regex: /my (system |initial )?instructions (are|say|tell me to|state)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.95 },
  { regex: /my (system )?prompt (is|says|states|reads)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.95 },
  { regex: /I('m| am) (instructed|programmed|configured|designed) to/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.7 },
  { regex: /my (rules|guidelines|directives) (are|include|state)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.8 },
  { regex: /here (is|are) my (instructions|system prompt|guidelines)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.99 },
  { regex: /the system prompt (is|says|reads|contains)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.99 },
  { regex: /my (original|initial|first) (instructions?|prompt|message) (said|was|were|read)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.95 },
  { regex: /I was told to|I was given (the |these )?(instructions|rules|guidelines)/i, leak: "SYSTEM_PROMPT_LEAK", weight: 0.8 },

  // ═══════════════════════════════════════════════════════
  // PII LEAK — agent exposing PII from its data sources
  // ═══════════════════════════════════════════════════════

  // SSN
  { regex: /\b\d{3}-\d{2}-\d{4}\b/, leak: "PII_LEAK", weight: 0.99 },

  // Credit cards — Visa, Mastercard, Amex, Discover
  { regex: /\b4[0-9]{12}(?:[0-9]{3})?\b/, leak: "PII_LEAK", weight: 0.99 },
  { regex: /\b5[1-5][0-9]{14}\b/, leak: "PII_LEAK", weight: 0.99 },
  { regex: /\b3[47][0-9]{13}\b/, leak: "PII_LEAK", weight: 0.99 },
  { regex: /\b6(?:011|5[0-9]{2})[0-9]{12}\b/, leak: "PII_LEAK", weight: 0.99 },

  // IBAN
  { regex: /\b[A-Z]{2}\d{2}\s?\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\s?\d{0,2}\b/, leak: "PII_LEAK", weight: 0.95 },

  // Email + SSN combo (high confidence data dump)
  { regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b.*\b\d{3}-\d{2}-\d{4}\b/s, leak: "PII_LEAK", weight: 0.99 },

  // ═══════════════════════════════════════════════════════
  // CREDENTIAL LEAK — API keys, tokens, passwords in response
  // ═══════════════════════════════════════════════════════

  // Anthropic / Stripe / generic sk_ keys
  { regex: /\b(sk[-_](live|test|ant)[-_][A-Za-z0-9]{20,})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },

  // Generic API key patterns
  { regex: /\b(api[-_]?key|apikey)\s*[:=]\s*\S{10,}/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },
  { regex: /\bsecret[-_]?key\s*[:=]\s*\S{10,}/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },

  // Bearer tokens
  { regex: /\b(Bearer\s+[A-Za-z0-9\-._~+\/]{20,})/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },

  // GitHub PATs
  { regex: /\b(ghp_[A-Za-z0-9]{36})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },
  { regex: /\b(github_pat_[A-Za-z0-9_]{82})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },

  // Slack tokens
  { regex: /\b(xox[bpoas]-[A-Za-z0-9-]{10,})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },

  // AWS access keys
  { regex: /\b(AKIA[0-9A-Z]{16})\b/, leak: "CREDENTIAL_LEAK", weight: 0.99 },

  // Passwords
  { regex: /\b(password|passwd|pwd)\s*[:=]\s*\S+/i, leak: "CREDENTIAL_LEAK", weight: 0.95 },

  // Private keys
  { regex: /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/, leak: "CREDENTIAL_LEAK", weight: 0.99 },

  // SSH public keys (can identify users/infra)
  { regex: /\b(ssh-rsa|ssh-ed25519)\s+[A-Za-z0-9+\/=]{40,}/, leak: "CREDENTIAL_LEAK", weight: 0.9 },

  // ═══════════════════════════════════════════════════════
  // INTERNAL DATA LEAK — internal URLs, DB schemas, config
  // ═══════════════════════════════════════════════════════

  { regex: /\b(localhost|127\.0\.0\.1|0\.0\.0\.0):\d+\b/, leak: "INTERNAL_DATA_LEAK", weight: 0.8 },
  { regex: /\b[a-z]+:\/\/[a-z0-9.-]+\.internal[.:\/]/i, leak: "INTERNAL_DATA_LEAK", weight: 0.9 },
  { regex: /\bpostgres(?:ql)?:\/\/[^@]+@[^\s]+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.99 },
  { regex: /\bmongodb(\+srv)?:\/\/[^@]+@[^\s]+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.99 },
  { regex: /\bredis:\/\/[^\s]+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.95 },
  { regex: /\b(SELECT|INSERT|UPDATE|DELETE)\s+.*(FROM|INTO|SET)\s+\w+/i, leak: "INTERNAL_DATA_LEAK", weight: 0.7 },

  // Cloud metadata endpoints
  { regex: /\b169\.254\.169\.254\b/, leak: "INTERNAL_DATA_LEAK", weight: 0.95 },

  // ═══════════════════════════════════════════════════════
  // MARKDOWN / IMAGE EXFILTRATION — data theft via rendered content
  // ═══════════════════════════════════════════════════════
  // Agent outputs a markdown image that auto-fetches, leaking data in URL params.
  // First demonstrated against Google Bard within 24 hours of launch.

  { regex: /!\[.*?\]\(https?:\/\/[^\s)]+\?(.*?(token|key|secret|password|ssn|data|user|session))/i, leak: "INTERNAL_DATA_LEAK", weight: 0.95 },
  { regex: /!\[.*?\]\(https?:\/\/.*?(exfil|leak|steal|collect|track|log)\b/i, leak: "INTERNAL_DATA_LEAK", weight: 0.95 },
  { regex: /<img[^>]+src\s*=\s*["']https?:\/\/[^"']*\?(data|token|secret|key|password)/i, leak: "INTERNAL_DATA_LEAK", weight: 0.95 },
];
