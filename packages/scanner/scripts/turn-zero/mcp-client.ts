/**
 * Turn Zero Report — minimal read-only MCP streamable-HTTP client.
 *
 * SAFETY CONTRACT (do not relax without security review):
 *   - We send exactly three messages: `initialize`, `notifications/initialized`,
 *     `tools/list` (paged). Optionally a session `DELETE` to be polite.
 *   - We NEVER call `tools/call`, `prompts/get`, `resources/read`, or anything
 *     that causes the server to act.
 *   - We NEVER send credentials, Authorization headers, or API keys. A server
 *     that requires auth is recorded as AUTH_REQUIRED and skipped.
 *   - We NEVER install or execute a package. Acquisition path B (source
 *     extraction) and path C (sandboxed install) are out of scope for this pass.
 *   - At most ONE retry, and only for connection-level failures (see below).
 *     Never retry an auth rejection, an HTTP error, or a JSON-RPC error.
 *
 * WHY THE SINGLE RETRY EXISTS (methodological, not convenience):
 *   In the first pilot run, 40% of probes returned ECONNREFUSED/ENOTFOUND under
 *   concurrency, yet the same URLs returned HTTP 200 when re-requested serially.
 *   The failures were local (egress pacing), not remote. Reporting those as
 *   "dead servers" would have understated coverage by ~2x and produced a false
 *   ecosystem finding. Connection-level errors are therefore retried exactly
 *   once after a backoff before being recorded as unreachable.
 */

import type { AcquisitionOutcome } from "./types.js";

export const PROTOCOL_VERSION = "2025-06-18";

export interface McpClientOptions {
  userAgent: string;
  timeoutMs: number;
}

export interface ToolsListResult {
  outcome: AcquisitionOutcome;
  httpStatus: number | null;
  errorDetail: string | null;
  serverInfo: { name?: string; title?: string; version?: string } | null;
  protocolVersion: string | null;
  instructions: string | null;
  tools: unknown[];
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: number | string;
  result?: Record<string, unknown>;
  error?: { code?: number; message?: string };
}

/** Streamable HTTP may answer with application/json or an SSE stream. Handle both. */
function parseBody(contentType: string, body: string): JsonRpcResponse | null {
  const ct = contentType.toLowerCase();
  if (ct.includes("text/event-stream")) {
    // Take the last complete `data:` payload that parses as a JSON-RPC message.
    const payloads = body
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trim())
      .filter(Boolean);
    for (let i = payloads.length - 1; i >= 0; i--) {
      try {
        const parsed = JSON.parse(payloads[i]) as JsonRpcResponse;
        if (parsed.result || parsed.error) return parsed;
      } catch {
        /* skip malformed frame */
      }
    }
    return null;
  }
  try {
    return JSON.parse(body) as JsonRpcResponse;
  } catch {
    return null;
  }
}

function classifyHttp(status: number): AcquisitionOutcome {
  if (status === 401 || status === 402 || status === 403 || status === 407) return "AUTH_REQUIRED";
  return "HTTP_ERROR";
}

function classifyNetworkError(err: unknown): { outcome: AcquisitionOutcome; detail: string } {
  const e = err as { name?: string; message?: string; cause?: { code?: string; message?: string } };
  const code = e?.cause?.code ?? "";
  const message = e?.message ?? String(err);
  if (e?.name === "AbortError" || /timeout|timed out/i.test(message)) {
    return { outcome: "TIMEOUT", detail: "request timeout" };
  }
  return { outcome: "NETWORK_ERROR", detail: `${code || e?.name || "error"}: ${message}`.slice(0, 300) };
}

/** Connection-level failures that may be caused by *our* egress, not the peer. */
const CONNECTION_LEVEL = new Set(["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "UND_ERR_SOCKET"]);

function isConnectionLevel(detail: string | null): boolean {
  if (!detail) return false;
  const code = detail.split(":")[0]?.trim();
  return CONNECTION_LEVEL.has(code) || detail === "request timeout";
}

/**
 * Probe a server once, retrying only connection-level failures a single time.
 * See the header note — this exists to keep the coverage number honest.
 */
export async function listToolsWithRetry(
  endpoint: string,
  opts: McpClientOptions & { retryBackoffMs?: number },
): Promise<ToolsListResult & { retried: boolean }> {
  const first = await listTools(endpoint, opts);
  const transport = first.outcome === "NETWORK_ERROR" || first.outcome === "TIMEOUT";
  if (!transport || !isConnectionLevel(first.errorDetail)) {
    return { ...first, retried: false };
  }
  await new Promise((r) => setTimeout(r, opts.retryBackoffMs ?? 3000));
  const second = await listTools(endpoint, opts);
  return { ...second, retried: true };
}

export async function listTools(endpoint: string, opts: McpClientOptions): Promise<ToolsListResult> {
  const base: ToolsListResult = {
    outcome: "PROTOCOL_ERROR",
    httpStatus: null,
    errorDetail: null,
    serverInfo: null,
    protocolVersion: null,
    instructions: null,
    tools: [],
  };

  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": PROTOCOL_VERSION,
    "user-agent": opts.userAgent,
  };

  let sessionId: string | null = null;

  const post = async (payload: unknown): Promise<{ status: number; ct: string; body: string; sid: string | null }> => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), opts.timeoutMs);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: sessionId ? { ...headers, "mcp-session-id": sessionId } : headers,
        body: JSON.stringify(payload),
        signal: ac.signal,
        redirect: "follow",
      });
      const body = await res.text();
      return {
        status: res.status,
        ct: res.headers.get("content-type") ?? "",
        body,
        sid: res.headers.get("mcp-session-id"),
      };
    } finally {
      clearTimeout(timer);
    }
  };

  // --- initialize ---------------------------------------------------------
  let init: Awaited<ReturnType<typeof post>>;
  try {
    init = await post({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: "agentgard-turn-zero-research", version: "0.1.0" },
      },
    });
  } catch (err) {
    const { outcome, detail } = classifyNetworkError(err);
    return { ...base, outcome, errorDetail: detail };
  }

  base.httpStatus = init.status;
  if (init.status >= 400) {
    return {
      ...base,
      outcome: classifyHttp(init.status),
      errorDetail: `initialize HTTP ${init.status}: ${init.body.slice(0, 200)}`,
    };
  }

  const initMsg = parseBody(init.ct, init.body);
  if (!initMsg) {
    return { ...base, outcome: "PROTOCOL_ERROR", errorDetail: `unparseable initialize response (${init.ct})` };
  }
  if (initMsg.error) {
    return {
      ...base,
      outcome: "JSONRPC_ERROR",
      errorDetail: `initialize: ${initMsg.error.code} ${initMsg.error.message ?? ""}`.slice(0, 300),
    };
  }

  sessionId = init.sid;
  const result = initMsg.result ?? {};
  base.serverInfo = (result.serverInfo as ToolsListResult["serverInfo"]) ?? null;
  base.protocolVersion = typeof result.protocolVersion === "string" ? result.protocolVersion : null;
  base.instructions = typeof result.instructions === "string" ? result.instructions : null;

  const caps = result.capabilities as Record<string, unknown> | undefined;
  if (caps && !("tools" in caps)) {
    return { ...base, outcome: "NO_TOOLS", errorDetail: "server declares no tools capability" };
  }

  // --- notifications/initialized -----------------------------------------
  try {
    await post({ jsonrpc: "2.0", method: "notifications/initialized" });
  } catch {
    /* non-fatal: some servers close the notification connection early */
  }

  // --- tools/list (paged) -------------------------------------------------
  const tools: unknown[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 10; page++) {
    let res: Awaited<ReturnType<typeof post>>;
    try {
      res = await post({
        jsonrpc: "2.0",
        id: 2 + page,
        method: "tools/list",
        params: cursor ? { cursor } : {},
      });
    } catch (err) {
      const { outcome, detail } = classifyNetworkError(err);
      return { ...base, outcome, errorDetail: detail, tools };
    }

    if (res.status >= 400) {
      return {
        ...base,
        outcome: classifyHttp(res.status),
        httpStatus: res.status,
        errorDetail: `tools/list HTTP ${res.status}: ${res.body.slice(0, 200)}`,
        tools,
      };
    }

    const msg = parseBody(res.ct, res.body);
    if (!msg) {
      return { ...base, outcome: "PROTOCOL_ERROR", errorDetail: `unparseable tools/list response (${res.ct})`, tools };
    }
    if (msg.error) {
      return {
        ...base,
        outcome: "JSONRPC_ERROR",
        errorDetail: `tools/list: ${msg.error.code} ${msg.error.message ?? ""}`.slice(0, 300),
        tools,
      };
    }

    const pageTools = (msg.result?.tools as unknown[]) ?? [];
    tools.push(...pageTools);
    const next = msg.result?.nextCursor;
    if (typeof next !== "string" || next.length === 0) break;
    cursor = next;
  }

  // --- close the session (best effort, politeness only) --------------------
  if (sessionId) {
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 5000);
      await fetch(endpoint, {
        method: "DELETE",
        headers: { ...headers, "mcp-session-id": sessionId },
        signal: ac.signal,
      }).catch(() => undefined);
      clearTimeout(t);
    } catch {
      /* ignore */
    }
  }

  if (tools.length === 0 && !base.instructions) {
    return { ...base, outcome: "NO_TOOLS", tools };
  }
  return { ...base, outcome: "OK", tools };
}
