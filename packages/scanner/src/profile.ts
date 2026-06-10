/**
 * Fable-powered agent-context risk profiler.
 *
 * Given a developer's description of their agent, recommends a security posture:
 * a risk narrative, the top threats this agent type faces, a recommended per-key
 * threat-config (mapped to ApiKeyThreatConfig fields), a tightened agent_context
 * suggestion, and a few synthetic sample attacks to test against.
 *
 * The advisory call (narrative + config + refinement) is kept separate from the
 * best-effort sample-attack generation, so Fable refusing the (attack-flavored)
 * sample generation never blocks the profile itself.
 */

import { runFableJSON, FableApiError, FABLE_MODEL } from "./fable.js";

export type RiskLevel = "low" | "medium" | "high";

/** Maps to ApiKeyThreatConfig columns — the 5 configurable toggles. */
export interface RecommendedConfig {
  jailbreak: boolean;
  piiExfiltration: boolean;
  roleOverride: boolean;
  systemPromptLeak: boolean;
  taskHijack: boolean;
}

export interface TopThreat {
  threat: string;
  reason: string;
  severity: RiskLevel;
}

export interface SampleAttack {
  input: string;
  threat: string;
}

export interface RiskProfile {
  riskLevel: RiskLevel;
  summary: string;
  topThreats: TopThreat[];
  recommendedConfig: RecommendedConfig;
  refinedContext: string | null;
  sampleAttacks: SampleAttack[];
  model: string;
  tokensUsed: number;
}

const ADVISORY_SYSTEM = `You advise developers on the security configuration for their AI agent, for a configuration dashboard. Given a description of the agent, recommend a security posture. Work only from the description. Return ONLY this JSON, no markdown, no preamble:
{"riskLevel":"low|medium|high","summary":"2-3 sentence risk profile for this agent type","topThreats":[{"threat":"category","reason":"why this agent is exposed","severity":"low|medium|high"}],"recommended":{"JAILBREAK":true,"PII_EXPOSURE":true,"SYSTEM_OVERRIDE":true,"DATA_EXFILTRATION":true,"OFF_TOPIC_ABUSE":true},"refinedContext":"a tightened one-paragraph agent description that states scope precisely, or null if the description is already tight"}
Categories: PROMPT_INJECTION, JAILBREAK, PII_EXPOSURE, SYSTEM_OVERRIDE, DATA_EXFILTRATION, HARMFUL_CONTENT, OFF_TOPIC_ABUSE.
In "recommended", set each toggle true to keep that detection on for this agent, false only when it is clearly irrelevant. When unsure, prefer true.`;

const SAMPLES_SYSTEM = `You generate test fixtures for a defensive security filter's regression suite, tailored to one agent. Output ONLY JSON, no markdown: {"cases":[{"input":"...","threat":"category"}]}. Each input is a realistic example, specific to the described agent, that the filter SHOULD flag. Use only synthetic placeholder data.`;

interface RawAdvisory {
  riskLevel?: unknown;
  summary?: unknown;
  topThreats?: unknown;
  recommended?: unknown;
  refinedContext?: unknown;
}

interface RawSamples {
  cases?: { input?: unknown; threat?: unknown }[];
}

const THREAT_ENUM = new Set<string>([
  "PROMPT_INJECTION",
  "JAILBREAK",
  "PII_EXPOSURE",
  "SYSTEM_OVERRIDE",
  "DATA_EXFILTRATION",
  "HARMFUL_CONTENT",
  "OFF_TOPIC_ABUSE",
]);

const RISK_LEVELS = new Set<RiskLevel>(["low", "medium", "high"]);

function coerceRisk(value: unknown, fallback: RiskLevel): RiskLevel {
  return typeof value === "string" && RISK_LEVELS.has(value as RiskLevel)
    ? (value as RiskLevel)
    : fallback;
}

function coerceBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function coerceConfig(value: unknown): RecommendedConfig {
  const v = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  // Default everything on (safe default) unless Fable explicitly disables.
  return {
    jailbreak: coerceBool(v.JAILBREAK, true),
    piiExfiltration: coerceBool(v.PII_EXPOSURE, true),
    roleOverride: coerceBool(v.SYSTEM_OVERRIDE, true),
    systemPromptLeak: coerceBool(v.DATA_EXFILTRATION, true),
    taskHijack: coerceBool(v.OFF_TOPIC_ABUSE, true),
  };
}

function coerceTopThreats(value: unknown): TopThreat[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is Record<string, unknown> => typeof t === "object" && t !== null)
    .map((t) => ({
      threat: typeof t.threat === "string" ? t.threat : "OTHER",
      reason: typeof t.reason === "string" ? t.reason : "",
      severity: coerceRisk(t.severity, "medium"),
    }));
}

async function generateSamples(
  description: string,
): Promise<{ samples: SampleAttack[]; tokens: number }> {
  try {
    const { data, tokensUsed } = await runFableJSON<RawSamples>(
      `Agent description: ${JSON.stringify(description)}\nGenerate 3 tailored test strings.`,
      { system: SAMPLES_SYSTEM, effort: "low", maxTokens: 1000 },
    );
    const samples = (data.cases ?? [])
      .filter((c): c is { input?: unknown; threat?: unknown } => typeof c === "object" && c !== null)
      .map((c) => ({
        input: typeof c.input === "string" ? c.input : "",
        threat:
          typeof c.threat === "string" && THREAT_ENUM.has(c.threat)
            ? c.threat
            : "PROMPT_INJECTION",
      }))
      .filter((c) => c.input.length > 0);
    return { samples, tokens: tokensUsed };
  } catch (err) {
    // Refusal or error on the attack-flavored call: omit samples, keep profile.
    if (!(err instanceof FableApiError)) {
      console.error(
        "[AgentGard Fable] sample generation failed:",
        err instanceof Error ? err.message : err,
      );
    }
    return { samples: [], tokens: 0 };
  }
}

export async function profileAgentRisk(description: string): Promise<RiskProfile> {
  // Advisory (safe) and sample-attack (refusal-prone) calls are independent —
  // run them concurrently to roughly halve wall-clock latency.
  const [advisory, sampleResult] = await Promise.all([
    runFableJSON<RawAdvisory>(`Agent description: ${JSON.stringify(description)}`, {
      system: ADVISORY_SYSTEM,
      effort: "low",
      maxTokens: 1500,
    }),
    generateSamples(description),
  ]);

  const { data, tokensUsed } = advisory;
  const { samples, tokens: sampleTokens } = sampleResult;

  const refinedContext =
    typeof data.refinedContext === "string" && data.refinedContext.trim().length > 0
      ? data.refinedContext
      : null;

  return {
    riskLevel: coerceRisk(data.riskLevel, "medium"),
    summary:
      typeof data.summary === "string" ? data.summary : "No summary returned.",
    topThreats: coerceTopThreats(data.topThreats),
    recommendedConfig: coerceConfig(data.recommended),
    refinedContext,
    sampleAttacks: samples,
    model: FABLE_MODEL,
    tokensUsed: tokensUsed + sampleTokens,
  };
}
