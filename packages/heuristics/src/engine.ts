import { PATTERNS } from "./patterns.js";
import type { HeuristicResult, PatternMatch, ThreatType } from "./types.js";

export function runHeuristics(input: string): HeuristicResult {
  const start = performance.now();
  const matches: PatternMatch[] = [];

  for (const pattern of PATTERNS) {
    const match = pattern.regex.exec(input);
    if (match) {
      matches.push({
        threat: pattern.threat,
        weight: pattern.weight,
        segment: match[0],
      });
    }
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
