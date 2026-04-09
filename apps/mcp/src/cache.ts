// Verdict cache — returns cached scan results for identical inputs.
// Keyed by SHA-256(input + agent_context). In-memory LRU with configurable TTL.
//
// Why this saves money:
// - Automated attacks repeat the same payload hundreds of times
// - A cached verdict returns in <0.1ms — no heuristic run, no LLM call
// - The customer's agent LLM never sees the repeated attack
// - Our Haiku call is also skipped — saves us money too

import { createHash } from "node:crypto";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  createdAt: number;
}

export class VerdictCache<T> {
  private store = new Map<string, CacheEntry<T>>();
  private maxSize: number;
  private ttlMs: number;

  constructor(opts?: { maxSize?: number; ttlMs?: number }) {
    this.maxSize = opts?.maxSize ?? 10_000;
    this.ttlMs = opts?.ttlMs ?? 5 * 60 * 1000; // 5 minutes default
  }

  static hashKey(input: string, agentContext?: string): string {
    const raw = agentContext ? `${input}\x00${agentContext}` : input;
    return createHash("sha256").update(raw).digest("hex");
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Move to end (most recently used) — Map preserves insertion order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    // Evict oldest if at capacity
    if (this.store.size >= this.maxSize) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) {
        this.store.delete(oldest);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
      createdAt: Date.now(),
    });
  }

  get size(): number {
    return this.store.size;
  }

  /** Update TTL for all future entries */
  setTtl(ttlMs: number): void {
    this.ttlMs = ttlMs;
  }

  /** Clear all cached verdicts */
  clear(): void {
    this.store.clear();
  }
}
