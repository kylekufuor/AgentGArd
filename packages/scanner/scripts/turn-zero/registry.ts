/**
 * Turn Zero Report — official MCP Registry enumeration.
 *
 * Frame: registry.modelcontextprotocol.io/v0/servers?version=latest
 * `version=latest` collapses the registry's per-version records to one record
 * per server name. Without it the API returns every published version, which
 * would inflate N by ~3x.
 */

import { canonicalJson, sha256 } from "./canonical.js";
import type { RegistryEnvelope, RegistryPage, ServerRecord } from "./types.js";

export const REGISTRY_BASE = "https://registry.modelcontextprotocol.io";

export interface EnumerateOptions {
  userAgent: string;
  timeoutMs: number;
  pageSize: number;
  maxPages: number;
  perRequestDelayMs: number;
}

export interface EnumerateResult {
  records: ServerRecord[];
  pages: number;
  truncated: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function flattenRecord(env: RegistryEnvelope): ServerRecord {
  const s = env.server;
  const official = env._meta?.["io.modelcontextprotocol.registry/official"];
  const slash = s.name.indexOf("/");
  const remotes = s.remotes ?? [];
  const packages = s.packages ?? [];

  // Hash the *declared contract*, excluding registry-side timestamps which
  // change for reasons unrelated to the definition. This is drift primitive #1.
  const registryRecordHash = sha256(
    canonicalJson({
      name: s.name,
      title: s.title ?? null,
      description: s.description ?? null,
      version: s.version ?? null,
      websiteUrl: s.websiteUrl ?? null,
      repository: s.repository ?? null,
      remotes,
      packages,
    }),
  );

  return {
    name: s.name,
    namespace: slash > 0 ? s.name.slice(0, slash) : s.name,
    shortName: slash > 0 ? s.name.slice(slash + 1) : s.name,
    title: s.title ?? null,
    description: s.description ?? null,
    version: s.version ?? null,
    status: official?.status ?? null,
    publishedAt: official?.publishedAt ?? null,
    updatedAt: official?.updatedAt ?? null,
    isLatest: official?.isLatest ?? null,
    repositoryUrl: s.repository?.url ?? null,
    hasRemotes: remotes.length > 0,
    hasPackages: packages.length > 0,
    remoteTypes: Array.from(new Set(remotes.map((r) => r.type ?? "unknown"))),
    remoteUrls: remotes.map((r) => r.url ?? "").filter(Boolean),
    remoteEndpoints: remotes
      .filter((r) => typeof r.url === "string" && r.url.length > 0)
      .map((r) => ({ type: r.type ?? "unknown", url: r.url as string })),
    packageRegistries: Array.from(new Set(packages.map((p) => p.registryType ?? "unknown"))),
    packageIdentifiers: packages.map((p) => p.identifier ?? "").filter(Boolean),
    registryRecordHash,
  };
}

export async function enumerateRegistry(opts: EnumerateOptions): Promise<EnumerateResult> {
  const records: ServerRecord[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  let pages = 0;
  let truncated = false;

  while (pages < opts.maxPages) {
    const url = new URL("/v0/servers", REGISTRY_BASE);
    url.searchParams.set("limit", String(opts.pageSize));
    url.searchParams.set("version", "latest");
    if (cursor) url.searchParams.set("cursor", cursor);

    // A 190-page walk must not be lost to one transient timeout. Bounded retry
    // with linear backoff; still fails loudly if the registry is genuinely down,
    // because a partial frame silently becomes a wrong denominator.
    let page: RegistryPage | null = null;
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 3 && page === null; attempt++) {
      if (attempt > 0) await sleep(1500 * attempt);
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), opts.timeoutMs);
      try {
        const res = await fetch(url, {
          headers: { accept: "application/json", "user-agent": opts.userAgent },
          signal: ac.signal,
        });
        if (!res.ok) throw new Error(`registry HTTP ${res.status} on page ${pages + 1}`);
        page = (await res.json()) as RegistryPage;
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
    if (page === null) {
      throw new Error(
        `registry enumeration failed at page ${pages + 1} after 3 attempts (cursor=${cursor ?? "<start>"}): ${String(lastErr)}`,
      );
    }

    pages++;
    for (const env of page.servers ?? []) {
      if (!env?.server?.name) continue;
      const rec = flattenRecord(env);
      // Defensive dedupe: `version=latest` should already guarantee uniqueness.
      if (seen.has(rec.name)) continue;
      seen.add(rec.name);
      records.push(rec);
    }

    cursor = page.metadata?.nextCursor;
    if (!cursor) break;
    if (pages >= opts.maxPages) truncated = true;
    await sleep(opts.perRequestDelayMs);
  }

  return { records, pages, truncated };
}
