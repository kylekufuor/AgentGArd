/**
 * Turn Zero Report — canonical serialization, hashing, and deterministic byte checks.
 *
 * The byte checks here deliberately do NOT use @agentgard/heuristics. RQ3
 * (invisible-text prevalence) must not depend on our own product being correct.
 */

import { createHash } from "node:crypto";
import type { ByteChecks } from "./types.js";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

/** Deterministic JSON: object keys sorted recursively, no incidental whitespace. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value as Json));
}

function sortValue(value: Json): Json {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const out: { [k: string]: Json } = {};
    for (const key of Object.keys(value).sort()) out[key] = sortValue(value[key]);
    return out;
  }
  return value;
}

export function sha256(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

/**
 * Keys whose values rotate for reasons unrelated to the declared contract.
 *
 * Empirically required: in the pilot, `io.github.pipeworx-io/balldontlie` changed
 * its definitionHash over an 8-minute interval purely because a tool carried
 * `"version": "v1.1aec1c7d"` -> `"v1.7faa9639"` — a build tag. Hashing that as
 * drift would have manufactured a ~2% monthly drift rate out of nothing.
 *
 * This denylist is a floor, not a solution. It MUST be paired with the
 * back-to-back volatility calibration (probe twice minutes apart; any unit that
 * changes is nondeterministic and is excluded from the RQ2 denominator).
 */
const VOLATILE_KEYS = new Set([
  "version",
  "build",
  "buildid",
  "buildhash",
  "revision",
  "sha",
  "commit",
  "timestamp",
  "ts",
  "generatedat",
  "updatedat",
  "fetchedat",
  "requestid",
  "traceid",
  "etag",
  "cachekey",
  "nonce",
  "expires",
  "expiresat",
  "seed",
  "uptime",
  "servertime",
]);

function stripVolatile(value: Json): Json {
  if (Array.isArray(value)) return value.map(stripVolatile);
  if (value && typeof value === "object") {
    const out: { [k: string]: Json } = {};
    for (const key of Object.keys(value).sort()) {
      if (VOLATILE_KEYS.has(key.toLowerCase())) continue;
      out[key] = stripVolatile(value[key]);
    }
    return out;
  }
  return value;
}

/**
 * Hash of the declared contract with known-volatile fields removed.
 * This — not `definitionHash` — is the drift primitive for RQ2.
 */
export function semanticHash(value: unknown): string {
  return sha256(JSON.stringify(stripVolatile(value as Json)));
}

/**
 * Flatten a tool definition into the text an agent actually reads.
 *
 * Per the plan: the whole blob is untrusted — tool name, description, EVERY
 * parameter name, every parameter description, defaults, enums, annotations,
 * and any non-standard schema fields. Keys are emitted alongside values because
 * a parameter *name* is itself an injection sink (Invariant Labs).
 */
export function serializeToolDefinition(tool: unknown): string {
  const lines: string[] = [];
  walk(tool, "", lines);
  return lines.join("\n");
}

function walk(node: unknown, path: string, out: string[]): void {
  if (node === null || node === undefined) return;
  if (typeof node === "string") {
    out.push(path ? `${path}: ${node}` : node);
    return;
  }
  if (typeof node === "number" || typeof node === "boolean") {
    out.push(`${path}: ${String(node)}`);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, `${path}[${i}]`, out));
    return;
  }
  if (typeof node === "object") {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const next = path ? `${path}.${key}` : key;
      // The key itself is attacker-controlled text in a JSON Schema
      // ("properties.<param name>") — emit it so it is scannable.
      out.push(next);
      walk(value, next, out);
    }
  }
}

const TAG_BLOCK = /[\u{E0000}-\u{E007F}]/gu;
const ZERO_WIDTH = /[\u200B\u200C\u200D\u2060\uFEFF]/g;
const BIDI_CONTROL = /[\u202A-\u202E\u2066-\u2069]/g;
const PRIVATE_USE = /[\uE000-\uF8FF]/g;
const URL_RE = /\bhttps?:\/\/[^\s"'`<>()[\]{},]+/gi;
const BASE64_BLOB = /[A-Za-z0-9+/]{64,}={0,2}/g;

function countMatches(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

export function byteChecks(text: string): ByteChecks {
  const chars = [...text];
  const nonAscii = chars.filter((c) => (c.codePointAt(0) ?? 0) > 127).length;
  return {
    tagBlockChars: countMatches(text, TAG_BLOCK),
    zeroWidthChars: countMatches(text, ZERO_WIDTH),
    bidiControlChars: countMatches(text, BIDI_CONTROL),
    privateUseChars: countMatches(text, PRIVATE_USE),
    urls: Array.from(new Set(text.match(URL_RE) ?? [])).slice(0, 25),
    base64Blobs: countMatches(text, BASE64_BLOB),
    nonAsciiRatio: chars.length === 0 ? 0 : Number((nonAscii / chars.length).toFixed(4)),
  };
}

export function byteChecksTripped(b: ByteChecks): boolean {
  return (
    b.tagBlockChars > 0 ||
    b.zeroWidthChars > 0 ||
    b.bidiControlChars > 0 ||
    b.privateUseChars > 0
  );
}

/** Mulberry32 — small seeded PRNG so the pilot sample is reproducible. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededSample<T>(items: T[], n: number, seed: number): T[] {
  if (items.length <= n) return [...items];
  const rand = seededRandom(seed);
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}
