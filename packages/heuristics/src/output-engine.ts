import { OUTPUT_PATTERNS } from "./output-patterns.js";
import type { OutputScanResult, LeakMatch, LeakType } from "./types.js";

export function runOutputHeuristics(output: string): OutputScanResult {
  const start = performance.now();
  const matches: LeakMatch[] = [];

  for (const pattern of OUTPUT_PATTERNS) {
    const match = pattern.regex.exec(output);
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
    return {
      score: 0,
      leaks: [],
      flaggedSegment: null,
      matched: false,
      latencyMs,
    };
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
    score: matches[0].weight,
    leaks,
    flaggedSegment: matches[0].segment,
    matched: true,
    latencyMs,
  };
}
