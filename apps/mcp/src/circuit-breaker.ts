// Circuit breaker — auto-rejects all requests from an API key
// after it triggers too many flagged scans in a time window.
//
// Why this saves money:
// - An attacker hammering an agent with 1,000 malicious inputs
//   costs the customer 1,000 LLM calls at ~$0.03 each = $30 burned
// - Circuit breaker trips after N flags (default 10) in M minutes (default 5)
// - Every subsequent request is instant-rejected: 0 compute, 0 LLM, 0 cost
// - Resets automatically after the window expires

export interface CircuitBreakerConfig {
  maxFlags: number;   // Flag count before tripping (default: 10)
  windowMs: number;   // Sliding window duration in ms (default: 5 minutes)
  enabled: boolean;
}

export interface CircuitBreakerStatus {
  tripped: boolean;
  flagCount: number;
  windowMs: number;
  maxFlags: number;
  resetsAt: number | null; // Unix ms when the breaker resets (null if not tripped)
}

interface FlagRecord {
  timestamps: number[];
}

const DEFAULT_CONFIG: CircuitBreakerConfig = {
  maxFlags: 10,
  windowMs: 5 * 60 * 1000, // 5 minutes
  enabled: true,
};

export class CircuitBreaker {
  private flags = new Map<string, FlagRecord>();
  private configs = new Map<string, CircuitBreakerConfig>();

  /** Get or create config for an API key */
  getConfig(apiKeyId: string): CircuitBreakerConfig {
    return this.configs.get(apiKeyId) ?? { ...DEFAULT_CONFIG };
  }

  /** Update config for an API key */
  configure(apiKeyId: string, partial: Partial<CircuitBreakerConfig>): CircuitBreakerConfig {
    const current = this.getConfig(apiKeyId);
    const updated = { ...current, ...partial };
    this.configs.set(apiKeyId, updated);
    return updated;
  }

  /** Record a flagged scan. Returns true if the breaker just tripped. */
  recordFlag(apiKeyId: string): boolean {
    const config = this.getConfig(apiKeyId);
    if (!config.enabled) return false;

    const now = Date.now();
    const record = this.flags.get(apiKeyId) ?? { timestamps: [] };

    // Prune timestamps outside the window
    record.timestamps = record.timestamps.filter(t => now - t < config.windowMs);
    record.timestamps.push(now);
    this.flags.set(apiKeyId, record);

    return record.timestamps.length >= config.maxFlags;
  }

  /** Check if the breaker is currently tripped for this key */
  isTripped(apiKeyId: string): boolean {
    const config = this.getConfig(apiKeyId);
    if (!config.enabled) return false;

    const record = this.flags.get(apiKeyId);
    if (!record) return false;

    const now = Date.now();
    // Prune expired timestamps
    record.timestamps = record.timestamps.filter(t => now - t < config.windowMs);

    if (record.timestamps.length === 0) {
      this.flags.delete(apiKeyId);
      return false;
    }

    return record.timestamps.length >= config.maxFlags;
  }

  /** Get current status for an API key */
  status(apiKeyId: string): CircuitBreakerStatus {
    const config = this.getConfig(apiKeyId);
    const record = this.flags.get(apiKeyId);
    const now = Date.now();

    if (!record || record.timestamps.length === 0) {
      return {
        tripped: false,
        flagCount: 0,
        windowMs: config.windowMs,
        maxFlags: config.maxFlags,
        resetsAt: null,
      };
    }

    // Prune expired
    record.timestamps = record.timestamps.filter(t => now - t < config.windowMs);
    const tripped = record.timestamps.length >= config.maxFlags;

    // Oldest flag in window determines when breaker resets
    const oldestFlag = record.timestamps.length > 0 ? record.timestamps[0] : null;
    const resetsAt = oldestFlag !== null ? oldestFlag + config.windowMs : null;

    return {
      tripped,
      flagCount: record.timestamps.length,
      windowMs: config.windowMs,
      maxFlags: config.maxFlags,
      resetsAt: tripped ? resetsAt : null,
    };
  }

  /** Reset the breaker for a specific key */
  reset(apiKeyId: string): void {
    this.flags.delete(apiKeyId);
  }
}
