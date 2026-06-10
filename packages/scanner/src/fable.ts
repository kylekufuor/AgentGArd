/**
 * Shared Claude Fable 5 client for AgentGard's premium reasoning surfaces.
 *
 * IMPORTANT: Fable is NOT used on the hot-path scanner (that stays Haiku-only
 * for cost control, per CLAUDE.md). Fable powers opt-in, low-volume, high-value
 * features: deep-dive analysis of flagged scans, the opt-in escalation tier,
 * the offline pattern/red-team dev tool, and agent-context risk profiling.
 *
 * Fable 5 uses a newer Messages API than the pinned @anthropic-ai/sdk (0.39)
 * knows about: extended thinking is `thinking: { type: "adaptive" }` and
 * reasoning depth is controlled by `output_config: { effort }`. To stay fully
 * typed (no `any`) without churning the SDK that the Haiku scanner depends on,
 * this wrapper calls the Messages API directly via fetch with precise types.
 *
 * The model id is read from FABLE_MODEL (default "claude-fable-5") so a single
 * env change re-points every feature if the id ever differs.
 */

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export const FABLE_MODEL = process.env.FABLE_MODEL ?? "claude-fable-5";

/** Reasoning-depth control. Higher = more thinking, more tokens, higher cost. */
export type FableEffort = "low" | "medium" | "high" | "xhigh" | "max";

/** Thrown when Fable is invoked without an Anthropic API key configured. */
export class FableNotConfiguredError extends Error {
  constructor() {
    super("Fable is not configured: ANTHROPIC_API_KEY is missing");
    this.name = "FableNotConfiguredError";
  }
}

/** Thrown when the Messages API returns a non-2xx response. */
export class FableApiError extends Error {
  readonly status: number;
  readonly apiType: string;
  constructor(status: number, apiType: string, message: string) {
    super(message);
    this.name = "FableApiError";
    this.status = status;
    this.apiType = apiType;
  }
}

/** True when the runtime has the credentials needed to call Fable. */
export function isFableConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export interface FableOptions {
  /** System prompt. */
  system?: string;
  /** Max output tokens. Default 2048. */
  maxTokens?: number;
  /** Enable adaptive extended thinking (returns reasoning). */
  thinking?: boolean;
  /** Reasoning-depth control. Omit to use the model default. */
  effort?: FableEffort;
  /** Sampling temperature. Applied only when thinking is off. */
  temperature?: number;
}

export interface FableResult {
  /** Concatenated text output (thinking blocks excluded). */
  text: string;
  /** Concatenated thinking output, or null when thinking was disabled. */
  thinking: string | null;
  tokensUsed: number;
  model: string;
}

interface FableMessage {
  role: "user" | "assistant";
  content: string;
}

interface FableRequestBody {
  model: string;
  max_tokens: number;
  messages: FableMessage[];
  system?: string;
  temperature?: number;
  thinking?: { type: "adaptive" };
  output_config?: { effort: FableEffort };
}

interface FableContentBlock {
  type: string;
  text?: string;
  thinking?: string;
}

interface FableUsage {
  input_tokens?: number;
  output_tokens?: number;
}

interface FableSuccessResponse {
  content: FableContentBlock[];
  usage: FableUsage;
  model: string;
  stop_reason?: string | null;
}

interface FableErrorResponse {
  type: "error";
  error: { type: string; message: string };
}

function isErrorResponse(data: unknown): data is FableErrorResponse {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { type?: unknown }).type === "error"
  );
}

/**
 * Run a single Fable completion. Throws FableNotConfiguredError when no key is
 * present, or FableApiError on a non-2xx response; otherwise surfaces network
 * errors. Callers are responsible for graceful degradation — none of Fable's
 * surfaces are on the hot path.
 */
export async function runFable(
  prompt: string,
  opts: FableOptions = {},
): Promise<FableResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new FableNotConfiguredError();
  }

  const thinkingOn = opts.thinking === true;
  const body: FableRequestBody = {
    model: FABLE_MODEL,
    max_tokens: opts.maxTokens ?? 2048,
    messages: [{ role: "user", content: prompt }],
  };
  if (opts.system) body.system = opts.system;
  if (thinkingOn) body.thinking = { type: "adaptive" };
  if (opts.effort) body.output_config = { effort: opts.effort };
  if (!thinkingOn && opts.temperature !== undefined) {
    body.temperature = opts.temperature;
  }

  const res = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const json: unknown = await res.json();

  if (!res.ok || isErrorResponse(json)) {
    const apiType = isErrorResponse(json) ? json.error.type : "http_error";
    const message = isErrorResponse(json)
      ? json.error.message
      : `Fable request failed with status ${res.status}`;
    throw new FableApiError(res.status, apiType, message);
  }

  const data = json as FableSuccessResponse;
  let text = "";
  let thinking = "";
  for (const block of data.content) {
    if (block.type === "text" && block.text) text += block.text;
    else if (block.type === "thinking" && block.thinking) {
      thinking += block.thinking;
    }
  }

  // Surface refusals and truncation as clear, typed errors instead of letting
  // callers (e.g. runFableJSON) trip over empty/partial output.
  if (text.trim().length === 0) {
    if (data.stop_reason === "refusal") {
      throw new FableApiError(
        res.status,
        "refusal",
        "Fable declined to analyze this content",
      );
    }
    throw new FableApiError(
      res.status,
      "empty_output",
      `Fable returned no text output (stop_reason: ${data.stop_reason ?? "unknown"})`,
    );
  }

  return {
    text: text.trim(),
    thinking: thinkingOn ? thinking.trim() : null,
    tokensUsed:
      (data.usage.input_tokens ?? 0) + (data.usage.output_tokens ?? 0),
    model: data.model ?? FABLE_MODEL,
  };
}

/**
 * Convenience wrapper for features that need a JSON object back. Strips
 * markdown fences and parses. Throws on invalid JSON (caller degrades).
 */
export async function runFableJSON<T>(
  prompt: string,
  opts: FableOptions = {},
): Promise<{ data: T; tokensUsed: number; thinking: string | null }> {
  const result = await runFable(prompt, opts);
  let jsonText = result.text.trim();
  if (jsonText.startsWith("```")) {
    jsonText = jsonText.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }
  const data = JSON.parse(jsonText) as T;
  return { data, tokensUsed: result.tokensUsed, thinking: result.thinking };
}
