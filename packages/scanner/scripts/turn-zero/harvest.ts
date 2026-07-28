/**
 * Turn Zero Report — MCP Registry harvester (acquisition path A only).
 *
 *   Plan: docs/launch/mcp-threat-report-plan.md
 *
 * What it does
 *   1. Enumerates the official MCP Registry frame (version=latest, cursor paged).
 *   2. Seeded-random-samples N servers that declare a streamable-HTTP remote.
 *   3. Read-only `initialize` + `tools/list` against each remote. Never `tools/call`.
 *   4. Hashes every unit (drift primitive) and runs BOTH:
 *        - Stage 1: runHeuristics() from @agentgard/heuristics (Layer 1, regex only,
 *          ZERO Anthropic tokens, zero cost).
 *        - Stage 2: deterministic byte checks written independently of our detector.
 *   5. Writes a timestamped snapshot JSON to a gitignored dir so a later run can diff.
 *
 * What it does NOT do
 *   - No package install, no package execution (acquisition path C is out of scope).
 *   - No `tools/call`, no auth, no credentials, no writes to any third-party server.
 *   - No LLM. Layer 2 is not invoked. Every number this produces is a RAW DETECTOR
 *     FLAG, not a finding. Findings require the two-reviewer process in plan §3.5.
 *
 * Usage (from repo root):
 *   pnpm --filter @agentgard/heuristics build
 *   pnpm --filter @agentgard/scanner exec tsx scripts/turn-zero/harvest.ts --limit 60
 *
 * Flags:
 *   --limit N        hard cap on servers to probe   (default 60; pilot safety)
 *   --seed N         sample seed                    (default 20260728)
 *   --concurrency N  parallel probes                (default 4)
 *   --timeout MS     per-request timeout            (default 15000)
 *   --host-delay MS  min interval per host          (default 1000)
 *   --global-delay MS min interval between any probes (default 300)
 *   --retry-backoff MS backoff before the single connection retry (default 3000)
 *   --max-pages N    registry pages to enumerate    (default 100)
 *   --registry-timeout MS timeout for registry pages  (default 45000; the
 *                    registry throttles hard after a few hundred page requests)
 *   --frame-from F   reuse the frame from a prior snapshot instead of
 *                    re-enumerating. Use for drift re-probes so we do not
 *                    re-crawl 190 registry pages just to re-read tools/list.
 *   --out DIR        output dir (default packages/scanner/turn-zero-out)
 *   --frame-only     enumerate the registry, skip all probing
 */

import { mkdir, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { runHeuristics } from "@agentgard/heuristics";
import {
  byteChecks,
  byteChecksTripped,
  canonicalJson,
  seededSample,
  semanticHash,
  serializeToolDefinition,
  sha256,
} from "./canonical.js";
import { listToolsWithRetry } from "./mcp-client.js";
import { REGISTRY_BASE, enumerateRegistry } from "./registry.js";
import type {
  AcquisitionResult,
  HarvestEntry,
  ScannedUnit,
  ServerRecord,
  Snapshot,
} from "./types.js";

/** Walk up from cwd to the pnpm workspace root so the script runs from anywhere. */
function findRepoRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 8; i++) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

const REPO_ROOT = findRepoRoot();

const CONTACT = "research@agentgard.dev";
const USER_AGENT = `AgentGard-TurnZero-Research/0.1 (read-only tools/list enumeration; +https://agentgard.dev/research; ${CONTACT})`;

// ---------------------------------------------------------------- args

interface Args {
  limit: number;
  seed: number;
  concurrency: number;
  timeoutMs: number;
  hostDelayMs: number;
  globalDelayMs: number;
  retryBackoffMs: number;
  maxPages: number;
  registryTimeoutMs: number;
  frameFrom: string | null;
  outDir: string;
  frameOnly: boolean;
}

function parseArgs(argv: string[]): Args {
  const get = (flag: string, fallback: number): number => {
    const i = argv.indexOf(flag);
    if (i === -1) return fallback;
    const v = Number(argv[i + 1]);
    return Number.isFinite(v) ? v : fallback;
  };
  const outIdx = argv.indexOf("--out");
  const frameIdx = argv.indexOf("--frame-from");
  return {
    limit: Math.max(1, Math.min(get("--limit", 60), 250)), // hard cap: this is a pilot
    seed: get("--seed", 20260728),
    concurrency: Math.max(1, Math.min(get("--concurrency", 4), 12)),
    timeoutMs: get("--timeout", 15_000),
    hostDelayMs: get("--host-delay", 1_000),
    globalDelayMs: get("--global-delay", 300),
    retryBackoffMs: get("--retry-backoff", 3_000),
    maxPages: get("--max-pages", 100),
    registryTimeoutMs: get("--registry-timeout", 45_000),
    frameFrom: frameIdx !== -1 && argv[frameIdx + 1] ? resolve(argv[frameIdx + 1]) : null,
    outDir: outIdx !== -1 && argv[outIdx + 1] ? resolve(argv[outIdx + 1]) : join(REPO_ROOT, "packages", "scanner", "turn-zero-out"),
    frameOnly: argv.includes("--frame-only"),
  };
}

// ---------------------------------------------------------------- provenance

function gitOut(args: string[]): string | null {
  try {
    return execFileSync("git", args, { cwd: REPO_ROOT, encoding: "utf8" }).trim() || null;
  } catch {
    return null;
  }
}

function detectorProvenance(): Snapshot["meta"]["detector"] {
  let version = "unknown";
  let patternsSha: string | null = null;
  try {
    const pkg = JSON.parse(readFileSync(join(REPO_ROOT, "packages", "heuristics", "package.json"), "utf8")) as {
      version?: string;
    };
    version = pkg.version ?? "unknown";
  } catch {
    /* ignore */
  }
  try {
    patternsSha = sha256(readFileSync(join(REPO_ROOT, "packages", "heuristics", "dist", "patterns.js"), "utf8"));
  } catch {
    /* ignore */
  }
  return {
    package: "@agentgard/heuristics",
    version,
    repoCommit: gitOut(["rev-parse", "HEAD"]),
    heuristicsCommit: gitOut(["log", "-1", "--format=%H", "--", "packages/heuristics"]),
    patternsSha256: patternsSha,
    layer: "HEURISTIC_L1_ONLY",
    llmUsed: false,
  };
}

// ---------------------------------------------------------------- rate limiting

/**
 * Two gates:
 *  - per-host: never more than one probe per host per `minIntervalMs` (politeness).
 *  - global:   never two probes started within `globalIntervalMs` of each other.
 *    The global gate is not politeness — it stops our own egress from producing
 *    spurious ECONNREFUSED, which would silently understate coverage.
 */
class HostLimiter {
  private next = new Map<string, number>();
  private globalNext = 0;
  constructor(
    private readonly minIntervalMs: number,
    private readonly globalIntervalMs: number,
  ) {}
  async acquire(host: string): Promise<void> {
    const now = Date.now();
    const hostEarliest = this.next.get(host) ?? 0;
    const earliest = Math.max(hostEarliest, this.globalNext, now);
    this.next.set(host, earliest + this.minIntervalMs);
    this.globalNext = earliest + this.globalIntervalMs;
    const wait = earliest - now;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  }
}

// ---------------------------------------------------------------- scanning

function scanUnit(
  unitId: string,
  kind: ScannedUnit["kind"],
  toolName: string | null,
  canonical: string,
  text: string,
  raw: unknown,
): ScannedUnit {
  const h = runHeuristics(text);
  return {
    unitId,
    kind,
    toolName,
    hash: sha256(canonical),
    semanticHash: semanticHash(raw),
    chars: text.length,
    heuristic: {
      score: h.score,
      threats: h.threats,
      flaggedSegment: h.flaggedSegment,
      matched: h.matched,
    },
    bytes: byteChecks(text),
  };
}

function pickEndpoint(rec: ServerRecord): string | null {
  // Only streamable-http. SSE is the deprecated transport and needs a different
  // handshake; servers that are SSE-only are recorded as a coverage gap, not
  // silently dropped.
  const match = rec.remoteEndpoints.find((r) => r.type === "streamable-http");
  return match?.url ?? null;
}

async function acquire(rec: ServerRecord, args: Args, limiter: HostLimiter): Promise<AcquisitionResult> {
  const empty = (outcome: AcquisitionResult["outcome"], endpoint: string | null): AcquisitionResult => ({
    outcome,
    endpoint,
    httpStatus: null,
    errorDetail: null,
    latencyMs: 0,
    serverInfo: null,
    protocolVersion: null,
    instructions: null,
    toolCount: 0,
    definitionHash: null,
    semanticDefinitionHash: null,
    units: [],
    rawToolsCanonical: null,
  });

  if (!rec.hasRemotes) return empty("NO_REMOTE", null);
  const endpoint = pickEndpoint(rec);
  if (!endpoint) return empty("NO_STREAMABLE_HTTP", rec.remoteUrls[0] ?? null);

  let host: string;
  try {
    host = new URL(endpoint).host;
  } catch {
    return { ...empty("NETWORK_ERROR", endpoint), errorDetail: "malformed remote url" };
  }

  await limiter.acquire(host);
  const t0 = Date.now();
  const res = await listToolsWithRetry(endpoint, {
    userAgent: USER_AGENT,
    timeoutMs: args.timeoutMs,
    retryBackoffMs: args.retryBackoffMs,
  });
  const latencyMs = Date.now() - t0;

  const units: ScannedUnit[] = [];

  // Server-level `instructions` is turn-zero text with the same authority as a
  // tool description — Trail of Bits' line jumping lands here too. Scan it.
  if (res.instructions && res.instructions.trim().length > 0) {
    units.push(
      scanUnit(
        "server_instructions",
        "server_instructions",
        null,
        canonicalJson({ instructions: res.instructions }),
        res.instructions,
        { instructions: res.instructions },
      ),
    );
  }

  for (const tool of res.tools) {
    const name = (tool as { name?: unknown })?.name;
    const toolName = typeof name === "string" ? name : null;
    const canonical = canonicalJson(tool);
    units.push(
      scanUnit(`tool:${toolName ?? "<unnamed>"}`, "tool_definition", toolName, canonical, serializeToolDefinition(tool), tool),
    );
  }

  const rawToolsCanonical = res.tools.length > 0 ? canonicalJson(res.tools) : null;
  const definitionHash =
    units.length > 0 ? sha256(canonicalJson(units.map((u) => [u.unitId, u.hash]).sort())) : null;
  const semanticDefinitionHash =
    units.length > 0 ? sha256(canonicalJson(units.map((u) => [u.unitId, u.semanticHash]).sort())) : null;

  return {
    outcome: res.outcome,
    endpoint,
    httpStatus: res.httpStatus,
    errorDetail: res.retried && res.errorDetail ? `${res.errorDetail} (after 1 retry)` : res.errorDetail,
    latencyMs,
    serverInfo: res.serverInfo,
    protocolVersion: res.protocolVersion,
    instructions: res.instructions,
    toolCount: res.tools.length,
    definitionHash,
    semanticDefinitionHash,
    units,
    rawToolsCanonical,
  };
}

// ---------------------------------------------------------------- pool

async function pool<T, R>(items: T[], size: number, worker: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
    for (;;) {
      const i = cursor++;
      if (i >= items.length) return;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

// ---------------------------------------------------------------- main

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const startedAt = new Date().toISOString();
  const snapshotId = startedAt.replace(/[:.]/g, "-");

  console.log("Turn Zero harvester — acquisition path A (remote tools/list) only");
  console.log(`  registry     ${REGISTRY_BASE}`);
  console.log(`  user-agent   ${USER_AGENT}`);
  console.log(`  sample cap   ${args.limit}   seed ${args.seed}`);
  console.log(
    `  concurrency  ${args.concurrency}   per-host >=${args.hostDelayMs}ms   global >=${args.globalDelayMs}ms   timeout ${args.timeoutMs}ms`,
  );
  console.log("");

  let frameResult: { records: ServerRecord[]; pages: number; truncated: boolean };
  if (args.frameFrom) {
    console.log(`[1/4] reusing frame from ${args.frameFrom} (no registry crawl) ...`);
    const prior = JSON.parse(readFileSync(args.frameFrom, "utf8")) as Snapshot;
    frameResult = { records: prior.frame, pages: 0, truncated: false };
  } else {
    console.log("[1/4] enumerating registry frame ...");
    frameResult = await enumerateRegistry({
      userAgent: USER_AGENT,
      timeoutMs: args.registryTimeoutMs,
      pageSize: 100,
      maxPages: args.maxPages,
      perRequestDelayMs: 400,
    });
  }
  const frame = frameResult.records;
  console.log(`      ${frame.length} servers across ${frameResult.pages} pages${frameResult.truncated ? " (TRUNCATED)" : ""}`);

  const withRemotes = frame.filter((r) => r.hasRemotes);
  const withPackages = frame.filter((r) => r.hasPackages);
  const streamable = frame.filter((r) => r.remoteTypes.includes("streamable-http"));
  console.log(`      remotes[] ${withRemotes.length} (${pct(withRemotes.length, frame.length)})`);
  console.log(`      packages[] ${withPackages.length} (${pct(withPackages.length, frame.length)})`);
  console.log(`      streamable-http ${streamable.length} (${pct(streamable.length, frame.length)})`);

  let entries: HarvestEntry[] = [];
  let sampled: ServerRecord[] = [];

  if (!args.frameOnly) {
    sampled = seededSample(streamable, args.limit, args.seed);
    console.log("");
    console.log(`[2/4] probing ${sampled.length} sampled servers (read-only) ...`);

    const limiter = new HostLimiter(args.hostDelayMs, args.globalDelayMs);
    let done = 0;
    entries = await pool(sampled, args.concurrency, async (rec) => {
      const acquisition = await acquire(rec, args, limiter);
      done++;
      const tag = acquisition.outcome === "OK" ? `OK ${acquisition.toolCount} tools` : acquisition.outcome;
      console.log(`      [${String(done).padStart(3)}/${sampled.length}] ${rec.name} -> ${tag}`);
      return { server: rec, acquisition };
    });
  } else {
    console.log("");
    console.log("[2/4] --frame-only: skipping probes");
  }

  console.log("");
  console.log("[3/4] writing snapshot ...");
  const snapshot: Snapshot = {
    meta: {
      snapshotId,
      startedAt,
      finishedAt: new Date().toISOString(),
      registryBaseUrl: REGISTRY_BASE,
      userAgent: USER_AGENT,
      contact: CONTACT,
      detector: detectorProvenance(),
      frame: {
        totalRegistryRecords: frame.length,
        registryPages: frameResult.pages,
        versionFilter: "latest",
        reusedFrom: args.frameFrom,
      },
      pilot: {
        isPilot: true,
        sampleCap: args.limit,
        sampleSeed: args.seed,
        sampledServers: sampled.length,
      },
      runtime: {
        concurrency: args.concurrency,
        perHostMinIntervalMs: args.hostDelayMs,
        globalMinIntervalMs: args.globalDelayMs,
        connectionRetries: 1,
        retryBackoffMs: args.retryBackoffMs,
        requestTimeoutMs: args.timeoutMs,
      },
    },
    frame,
    entries,
  };

  await mkdir(args.outDir, { recursive: true });
  const snapPath = join(args.outDir, `snapshot-${snapshotId}.json`);
  await writeFile(snapPath, JSON.stringify(snapshot, null, 2), "utf8");
  await writeFile(join(args.outDir, "latest.json"), JSON.stringify(snapshot, null, 2), "utf8");
  console.log(`      ${snapPath}`);

  console.log("");
  console.log("[4/4] summary");
  printSummary(snapshot);
}

function pct(n: number, d: number): string {
  return d === 0 ? "0.0%" : `${((n / d) * 100).toFixed(1)}%`;
}

function printSummary(snap: Snapshot): void {
  const { entries, frame } = snap;
  const outcomes = new Map<string, number>();
  for (const e of entries) outcomes.set(e.acquisition.outcome, (outcomes.get(e.acquisition.outcome) ?? 0) + 1);

  const ok = entries.filter((e) => e.acquisition.outcome === "OK");
  const units = entries.flatMap((e) => e.acquisition.units);
  const toolUnits = units.filter((u) => u.kind === "tool_definition");

  console.log("");
  console.log(`  frame N .................. ${frame.length}`);
  console.log(`  sampled .................. ${entries.length}`);
  console.log(`  definitions retrieved .... ${ok.length} (${pct(ok.length, entries.length)} of sample)`);
  console.log(`  tool definitions ......... ${toolUnits.length}`);
  console.log(`  server instruction blocks  ${units.length - toolUnits.length}`);
  console.log("");
  console.log("  acquisition outcomes:");
  for (const [k, v] of [...outcomes.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`    ${k.padEnd(20)} ${String(v).padStart(4)}  ${pct(v, entries.length)}`);
  }

  const flagged = units.filter((u) => u.heuristic.matched);
  const byThreat = new Map<string, number>();
  for (const u of flagged) for (const t of u.heuristic.threats) byThreat.set(t, (byThreat.get(t) ?? 0) + 1);

  console.log("");
  console.log("  RAW DETECTOR FLAG RATE — NOT A FINDING (plan section 3.5)");
  console.log("  Layer 1 heuristics only. Includes false positives. Every hit");
  console.log("  requires two-reviewer manual verification before publication.");
  console.log(`    units scanned .......... ${units.length}`);
  console.log(`    units flagged .......... ${flagged.length} (${pct(flagged.length, units.length)})`);
  const flaggedServers = new Set(
    entries.filter((e) => e.acquisition.units.some((u) => u.heuristic.matched)).map((e) => e.server.name),
  );
  console.log(`    servers w/ >=1 flag .... ${flaggedServers.size} (${pct(flaggedServers.size, ok.length)} of retrieved)`);
  for (const [k, v] of [...byThreat.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`      ${k.padEnd(24)} ${String(v).padStart(4)}`);
  }

  const tripped = units.filter((u) => byteChecksTripped(u.bytes));
  console.log("");
  console.log("  Stage 2 deterministic byte checks (independent of our detector):");
  console.log(`    units with invisible/bidi/PUA chars .. ${tripped.length} (${pct(tripped.length, units.length)})`);
  console.log(`      tag block (U+E0000-E007F) ......... ${units.filter((u) => u.bytes.tagBlockChars > 0).length}`);
  console.log(`      zero-width ........................ ${units.filter((u) => u.bytes.zeroWidthChars > 0).length}`);
  console.log(`      bidi controls ..................... ${units.filter((u) => u.bytes.bidiControlChars > 0).length}`);
  console.log(`      private use area .................. ${units.filter((u) => u.bytes.privateUseChars > 0).length}`);
  console.log(`    units containing >=1 URL ............ ${units.filter((u) => u.bytes.urls.length > 0).length}`);
  console.log("");
  console.log("  Drift baseline recorded. Re-run and diff `definitionHash` (retrieved");
  console.log("  servers) and `registryRecordHash` (whole frame) to measure RQ2.");
}

main().catch((err) => {
  console.error("harvest failed:", err);
  process.exitCode = 1;
});
