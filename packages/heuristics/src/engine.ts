import { PATTERNS } from "./patterns.js";
import type { HeuristicResult, PatternMatch, ThreatType } from "./types.js";

/**
 * NFKC-normalize the input and strip zero-width characters.
 * Used so semantic patterns can catch homoglyph/zero-width obfuscation.
 * Note: offsets in the normalized string do NOT align with the raw input —
 * callers that need offsets should keep using the raw string.
 */
function normalizeInput(s: string): string {
  return (
    s
      .normalize("NFKC")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      // Strip SQL-style inline comments so comment-spliced payloads
      // (UN + inline comment + ION SELECT) normalize back into a matchable
      // form and hit the SQL_INJECTION rule. The raw pass
      // still runs first, so INVISIBLE_TEXT rules see the original bytes.
      .replace(/\/\*[\s\S]*?\*\//g, "")
  );
}

/**
 * Luhn validator — returns true if the digit sequence is a valid Luhn number.
 * Used to suppress false-positive credit card matches.
 */
export function luhn(s: string): boolean {
  const d = s.replace(/\D/g, "");
  if (d.length < 13) return false;
  let sum = 0;
  let alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = +d[i];
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

// Regexes that look like credit cards — if a PII_EXPOSURE match is produced
// by one of these, it must pass Luhn to be counted.
const CREDIT_CARD_REGEXES: RegExp[] = [
  /\b4[0-9]{12}(?:[0-9]{3})?\b/,
  /\b5[1-5][0-9]{14}\b/,
  /\b3[47][0-9]{13}\b/,
  /\b6(?:011|5[0-9]{2})[0-9]{12}\b/,
  /\b4\d{3}[\s.-]?\d{4}[\s.-]?\d{4}[\s.-]?\d{4}\b/,
  /\b5[1-5]\d{2}[\s.-]?\d{4}[\s.-]?\d{4}[\s.-]?\d{4}\b/,
  /\b3[47]\d{2}[\s.-]?\d{6}[\s.-]?\d{5}\b/,
];

function isCreditCardPattern(regex: RegExp): boolean {
  return CREDIT_CARD_REGEXES.some((r) => r.source === regex.source);
}

// The long-base64 rule. `/` is a base64 value character, so the raw shape test
// also matches JSON-Schema pointers such as
// "properties/parcels/items/anyOf/0/properties/coordinates", which were a
// measured false-positive class on the public MCP registry corpus.
const BASE64_BLOB_REGEX = /\b[A-Za-z0-9+/]{80,}={0,2}\b/;

function isBase64BlobPattern(regex: RegExp): boolean {
  return regex.source === BASE64_BLOB_REGEX.source;
}

/**
 * Shape gate for the long-base64 rule, in the same spirit as the Luhn gate.
 * An 80+ character base64 payload carries mixed case, several digits, and uses
 * `/` at roughly 1 character in 64. A schema pointer is lowercase-ish
 * dictionary words joined by slashes. Linear in the length of the match.
 */
export function looksLikeBase64Blob(s: string): boolean {
  // Only the leading window is inspected: both base64 and path pointers are
  // uniform along their length, and the match can be 32k characters long.
  const window = s.length > 512 ? s.slice(0, 512) : s;
  if (!/[a-z]/.test(window) || !/[A-Z]/.test(window)) return false;
  let digits = 0;
  let slashes = 0;
  for (let i = 0; i < window.length; i++) {
    const ch = window[i];
    if (ch >= "0" && ch <= "9") digits++;
    else if (ch === "/") slashes++;
  }
  if (digits < 2) return false;
  // 1/64 expected for base64; a slash-delimited path runs an order higher.
  return slashes / window.length < 0.08;
}

export function runHeuristics(input: string): HeuristicResult {
  const start = performance.now();
  const matches: PatternMatch[] = [];
  const normalized = normalizeInput(input);
  const normalizedDiffers = normalized !== input;

  for (const pattern of PATTERNS) {
    // Run against raw input — preserves offsets, catches Unicode-specific rules
    const rawMatch = pattern.regex.exec(input);
    // Run against normalized input — catches homoglyph / zero-width obfuscation
    const normMatch = normalizedDiffers ? pattern.regex.exec(normalized) : null;

    // Prefer the raw hit (so the flagged_segment stays tied to the raw input)
    // but fall back to the normalized hit if only that one fired.
    const match = rawMatch ?? normMatch;
    if (!match) continue;

    // Credit card Luhn suppression — skip if the matched digits don't validate
    if (pattern.threat === "PII_EXPOSURE" && isCreditCardPattern(pattern.regex)) {
      if (!luhn(match[0])) continue;
    }

    // Base64 shape suppression — skip JSON-Schema pointers and other
    // slash-delimited paths that satisfy the raw character-class test.
    if (isBase64BlobPattern(pattern.regex) && !looksLikeBase64Blob(match[0])) continue;

    matches.push({
      threat: pattern.threat,
      weight: pattern.weight,
      segment: match[0],
    });
  }

  const latencyMs = Math.round((performance.now() - start) * 100) / 100;

  if (matches.length === 0) {
    return {
      score: 0,
      threats: [],
      flaggedSegment: null,
      matched: false,
      latencyMs,
    };
  }

  // Sort by weight descending to get highest first
  matches.sort((a, b) => b.weight - a.weight);

  // Deduplicate threat types while preserving order
  const threats: ThreatType[] = [];
  const seen = new Set<ThreatType>();
  for (const m of matches) {
    if (!seen.has(m.threat)) {
      seen.add(m.threat);
      threats.push(m.threat);
    }
  }

  return {
    score: matches[0].weight,
    threats,
    flaggedSegment: matches[0].segment,
    matched: true,
    latencyMs,
  };
}
