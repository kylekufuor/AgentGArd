/**
 * Turn Zero Report — shared types for the registry harvester.
 *
 * Research tooling only. Not part of the shipped build (scanner tsconfig
 * includes ./src only). See docs/launch/mcp-threat-report-plan.md.
 */

import type { ThreatType } from "@agentgard/heuristics";

/** Raw shape returned by registry.modelcontextprotocol.io/v0/servers. */
export interface RegistryRemote {
  type?: string;
  url?: string;
  headers?: unknown;
}

export interface RegistryPackage {
  registryType?: string;
  registryBaseUrl?: string;
  identifier?: string;
  version?: string;
  transport?: { type?: string; url?: string };
}

export interface RegistryServerBody {
  $schema?: string;
  name: string;
  description?: string;
  title?: string;
  version?: string;
  websiteUrl?: string;
  repository?: { url?: string; source?: string; id?: string };
  remotes?: RegistryRemote[];
  packages?: RegistryPackage[];
}

export interface RegistryOfficialMeta {
  status?: string;
  statusChangedAt?: string;
  publishedAt?: string;
  updatedAt?: string;
  isLatest?: boolean;
}

export interface RegistryEnvelope {
  server: RegistryServerBody;
  _meta?: Record<string, unknown> & {
    "io.modelcontextprotocol.registry/official"?: RegistryOfficialMeta;
  };
}

export interface RegistryPage {
  servers: RegistryEnvelope[];
  metadata?: { nextCursor?: string; count?: number };
}

/** Flattened per-server registry record we persist for every server in the frame. */
export interface ServerRecord {
  name: string;
  namespace: string;
  shortName: string;
  title: string | null;
  description: string | null;
  version: string | null;
  status: string | null;
  publishedAt: string | null;
  updatedAt: string | null;
  isLatest: boolean | null;
  repositoryUrl: string | null;
  hasRemotes: boolean;
  hasPackages: boolean;
  remoteTypes: string[];
  remoteUrls: string[];
  /** type/url pairs, order preserved. `remoteTypes` is deduped and MUST NOT be
   *  used to index `remoteUrls`. */
  remoteEndpoints: { type: string; url: string }[];
  packageRegistries: string[];
  packageIdentifiers: string[];
  /**
   * SHA-256 over the canonicalized registry record (excluding volatile _meta
   * timestamps). Drift primitive #1: measurable at 100% frame coverage.
   */
  registryRecordHash: string;
}

export type AcquisitionOutcome =
  | "OK"
  | "NO_REMOTE"
  | "NO_STREAMABLE_HTTP"
  | "AUTH_REQUIRED"
  | "HTTP_ERROR"
  | "JSONRPC_ERROR"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "PROTOCOL_ERROR"
  | "NO_TOOLS";

/** Deterministic byte-level checks, run independently of the AgentGard detector. */
export interface ByteChecks {
  tagBlockChars: number; // U+E0000–U+E007F
  zeroWidthChars: number; // ZWSP/ZWNJ/ZWJ/WJ/BOM
  bidiControlChars: number; // U+202A–202E, U+2066–2069
  privateUseChars: number; // U+E000–U+F8FF
  urls: string[];
  base64Blobs: number; // >= 64 chars of contiguous base64 alphabet
  nonAsciiRatio: number;
}

export interface ScannedUnit {
  /** "tool:<toolName>" or "server_instructions" */
  unitId: string;
  kind: "tool_definition" | "server_instructions";
  toolName: string | null;
  /** SHA-256 of the canonical JSON of this unit. Includes volatile fields. */
  hash: string;
  /** SHA-256 with known-volatile fields (build tags, timestamps) stripped.
   *  THIS is the drift primitive for RQ2 — see canonical.ts VOLATILE_KEYS. */
  semanticHash: string;
  chars: number;
  /** Layer 1 only — pure regex, zero Anthropic tokens. */
  heuristic: {
    score: number;
    threats: ThreatType[];
    flaggedSegment: string | null;
    matched: boolean;
  };
  bytes: ByteChecks;
}

export interface AcquisitionResult {
  outcome: AcquisitionOutcome;
  endpoint: string | null;
  httpStatus: number | null;
  errorDetail: string | null;
  latencyMs: number;
  serverInfo: { name?: string; title?: string; version?: string } | null;
  protocolVersion: string | null;
  instructions: string | null;
  toolCount: number;
  /** SHA-256 over the full ordered set of unit hashes. Includes volatile fields. */
  definitionHash: string | null;
  /** SHA-256 over the ordered set of unit semanticHashes. Use for RQ2. */
  semanticDefinitionHash: string | null;
  units: ScannedUnit[];
  /** Verbatim canonical JSON of what we retrieved, for the replay bundle. */
  rawToolsCanonical: string | null;
}

export interface HarvestEntry {
  server: ServerRecord;
  acquisition: AcquisitionResult;
}

export interface SnapshotMeta {
  snapshotId: string;
  startedAt: string;
  finishedAt: string;
  registryBaseUrl: string;
  userAgent: string;
  contact: string;
  /** Pinned detector provenance — a report with an unpinned detector is not reproducible. */
  detector: {
    package: string;
    version: string;
    repoCommit: string | null;
    heuristicsCommit: string | null;
    patternsSha256: string | null;
    layer: "HEURISTIC_L1_ONLY";
    llmUsed: false;
  };
  frame: {
    totalRegistryRecords: number;
    registryPages: number;
    versionFilter: string;
    /** Set when the frame was reused from a prior snapshot rather than re-crawled. */
    reusedFrom: string | null;
  };
  pilot: {
    isPilot: boolean;
    sampleCap: number;
    sampleSeed: number;
    sampledServers: number;
  };
  runtime: {
    concurrency: number;
    perHostMinIntervalMs: number;
    globalMinIntervalMs: number;
    connectionRetries: number;
    retryBackoffMs: number;
    requestTimeoutMs: number;
  };
}

export interface Snapshot {
  meta: SnapshotMeta;
  /** Every server in the enumerated frame (metadata only). */
  frame: ServerRecord[];
  /** Only the sampled servers we attempted acquisition on. */
  entries: HarvestEntry[];
}
