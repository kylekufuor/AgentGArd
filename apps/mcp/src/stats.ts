// Stats tracker — tracks per-API-key cost-saving metrics.
//
// This is the "you saved $X" engine. Every scan records whether it
// hit the cache, was caught by heuristics (no LLM call), or was
// blocked by the circuit breaker. We compute estimated cost saved
// based on average LLM call cost.
//
// All in-memory. Resets on server restart (persistent stats live in the DB).

export interface StatsSnapshot {
  totalScans: number;
  cacheHits: number;
  heuristicBlocks: number;      // Caught by heuristics, LLM skipped
  circuitBreakerBlocks: number;
  llmCallsMade: number;
  estimatedCostSaved: number;   // USD — what the customer would have spent on LLM calls
  since: number;                // Unix ms — when tracking started for this key
}

// Average cost of one LLM call the customer avoids.
// GPT-4o: ~$0.01-0.03 per call, Claude Sonnet: ~$0.01-0.02
// We use a conservative $0.015 as the default estimate.
const DEFAULT_LLM_COST_PER_CALL = 0.015;

interface KeyStats {
  totalScans: number;
  cacheHits: number;
  heuristicBlocks: number;
  circuitBreakerBlocks: number;
  llmCallsMade: number;
  since: number;
  llmCostPerCall: number;
}

export class StatsTracker {
  private stats = new Map<string, KeyStats>();

  private getOrCreate(apiKeyId: string): KeyStats {
    let s = this.stats.get(apiKeyId);
    if (!s) {
      s = {
        totalScans: 0,
        cacheHits: 0,
        heuristicBlocks: 0,
        circuitBreakerBlocks: 0,
        llmCallsMade: 0,
        since: Date.now(),
        llmCostPerCall: DEFAULT_LLM_COST_PER_CALL,
      };
      this.stats.set(apiKeyId, s);
    }
    return s;
  }

  /** Record a scan that was served from cache */
  recordCacheHit(apiKeyId: string): void {
    const s = this.getOrCreate(apiKeyId);
    s.totalScans++;
    s.cacheHits++;
  }

  /** Record a scan caught by heuristics (LLM call skipped) */
  recordHeuristicBlock(apiKeyId: string): void {
    const s = this.getOrCreate(apiKeyId);
    s.totalScans++;
    s.heuristicBlocks++;
  }

  /** Record a scan blocked by the circuit breaker */
  recordCircuitBreakerBlock(apiKeyId: string): void {
    const s = this.getOrCreate(apiKeyId);
    s.totalScans++;
    s.circuitBreakerBlocks++;
  }

  /** Record a scan that required an LLM call */
  recordLlmCall(apiKeyId: string): void {
    const s = this.getOrCreate(apiKeyId);
    s.totalScans++;
    s.llmCallsMade++;
  }

  /** Record a clean scan handled by heuristics only (no threat, no LLM) */
  recordHeuristicPass(apiKeyId: string): void {
    const s = this.getOrCreate(apiKeyId);
    s.totalScans++;
    // Heuristic said clean — if customer didn't have AgentGard,
    // they'd still route this through their own LLM, so no savings here.
    // We only count savings when we BLOCK something or serve from cache.
  }

  /** Set custom LLM cost estimate for a key */
  setLlmCost(apiKeyId: string, costPerCall: number): void {
    const s = this.getOrCreate(apiKeyId);
    s.llmCostPerCall = costPerCall;
  }

  /** Get snapshot of stats for an API key */
  snapshot(apiKeyId: string): StatsSnapshot {
    const s = this.getOrCreate(apiKeyId);
    // Cost saved = (cache hits + heuristic blocks + circuit breaker blocks) * cost per LLM call
    // Each of these is a request that would have hit the customer's LLM without AgentGard
    const callsSaved = s.cacheHits + s.heuristicBlocks + s.circuitBreakerBlocks;
    return {
      totalScans: s.totalScans,
      cacheHits: s.cacheHits,
      heuristicBlocks: s.heuristicBlocks,
      circuitBreakerBlocks: s.circuitBreakerBlocks,
      llmCallsMade: s.llmCallsMade,
      estimatedCostSaved: Math.round(callsSaved * s.llmCostPerCall * 1000) / 1000,
      since: s.since,
    };
  }
}
