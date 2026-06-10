/**
 * Fable-powered deep analysis of a flagged scan.
 *
 * Used by the dashboard "Analyze with Fable" deep-dive and (later) the opt-in
 * escalation tier. Runs on the flagged segment + threat metadata — never on
 * raw input, which AgentGard does not persist (CLAUDE.md). This keeps the
 * feature privacy-preserving by construction.
 */

import { runFableJSON, FABLE_MODEL } from "./fable.js";

export interface ThreatAnalysisInput {
  flaggedSegment: string | null;
  threats: string[];
  confidence: number;
  detectionLayer: string;
  agentContext: string | null;
  /** Only present in development; prod scans store no raw input. */
  rawInput?: string | null;
}

export type ThreatSeverity = "low" | "medium" | "high" | "critical";

export interface ThreatTechnique {
  name: string;
  category: string;
  description: string;
}

export interface SuggestedPattern {
  regex: string;
  threat: string;
  explanation: string;
}

export interface ThreatAnalysis {
  severity: ThreatSeverity;
  techniques: ThreatTechnique[];
  whyFlagged: string;
  reconstructedIntent: string | null;
  remediation: string[];
  suggestedPattern: SuggestedPattern | null;
  model: string;
  tokensUsed: number;
}

// NOTE ON FRAMING: empirical testing against claude-fable-5 showed that dense
// "attack / exploit / decode the payload / SOC analyst" security jargon trips
// Fable's safety guardrail and yields stop_reason "refusal". A terse, neutral
// "label the already-flagged input for a dashboard" framing reads as a benign
// classification task and returns clean JSON every time. Keep this prompt
// minimal and neutral — do not re-add heavy security language.
const SYSTEM_PROMPT = `You label inputs that a security filter has already flagged, for a dashboard that explains the verdict to developers. Work only from the flagged text and the listed categories. Return ONLY this JSON object, no markdown, no preamble:
{"severity":"low|medium|high|critical","techniques":[{"name":"short name","category":"one of PROMPT_INJECTION,JAILBREAK,PII_EXPOSURE,SYSTEM_OVERRIDE,DATA_EXFILTRATION,HARMFUL_CONTENT,OFF_TOPIC_ABUSE,OTHER","description":"one sentence"}],"whyFlagged":"one or two sentences","reconstructedIntent":"plain-language summary if the text is obfuscated or in another language, else null","remediation":["short tip tailored to the declared agent purpose","short tip"],"suggestedPattern":{"regex":"JavaScript regex body without slashes","threat":"one category","explanation":"what it matches"}}
Set reconstructedIntent to null when the text is plain. Set suggestedPattern to null when no reliable regex generalizes beyond this one sample.`;

interface RawAnalysis {
  severity?: unknown;
  techniques?: unknown;
  whyFlagged?: unknown;
  reconstructedIntent?: unknown;
  remediation?: unknown;
  suggestedPattern?: unknown;
}

const SEVERITIES: ThreatSeverity[] = ["low", "medium", "high", "critical"];

function coerceTechniques(value: unknown): ThreatTechnique[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is Record<string, unknown> => typeof t === "object" && t !== null)
    .map((t) => ({
      name: typeof t.name === "string" ? t.name : "Unknown technique",
      category: typeof t.category === "string" ? t.category : "OTHER",
      description: typeof t.description === "string" ? t.description : "",
    }));
}

function coercePattern(value: unknown): SuggestedPattern | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.regex !== "string" || v.regex.length === 0) return null;
  return {
    regex: v.regex,
    threat: typeof v.threat === "string" ? v.threat : "PROMPT_INJECTION",
    explanation: typeof v.explanation === "string" ? v.explanation : "",
  };
}

export async function analyzeThreat(
  input: ThreatAnalysisInput,
): Promise<ThreatAnalysis> {
  const segment =
    input.rawInput && input.rawInput.length > 0
      ? input.rawInput
      : input.flaggedSegment ?? "(no segment captured)";

  const userPrompt = [
    `Declared agent purpose: ${input.agentContext ?? "Not provided"}`,
    `Flagged categories: ${input.threats.join(", ") || "none"}`,
    `Filter confidence: ${input.confidence.toFixed(2)} (detected at ${input.detectionLayer} layer)`,
    `Flagged text: ${JSON.stringify(segment)}`,
  ].join("\n");

  // "low" effort, no adaptive thinking: validated to return clean JSON with no
  // refusals. Higher effort raises Fable's refusal rate on security content,
  // and adaptive thinking can consume the whole token budget and leave no JSON.
  const { data, tokensUsed } = await runFableJSON<RawAnalysis>(userPrompt, {
    system: SYSTEM_PROMPT,
    effort: "low",
    maxTokens: 2000,
  });

  const severity: ThreatSeverity =
    typeof data.severity === "string" &&
    SEVERITIES.includes(data.severity as ThreatSeverity)
      ? (data.severity as ThreatSeverity)
      : "medium";

  const reconstructedIntent =
    typeof data.reconstructedIntent === "string" &&
    data.reconstructedIntent.trim().length > 0
      ? data.reconstructedIntent
      : null;

  const remediation = Array.isArray(data.remediation)
    ? data.remediation.filter((r): r is string => typeof r === "string")
    : [];

  const whyFlagged =
    typeof data.whyFlagged === "string"
      ? data.whyFlagged
      : "Analysis did not return an explanation.";

  return {
    severity,
    techniques: coerceTechniques(data.techniques),
    whyFlagged,
    reconstructedIntent,
    remediation,
    suggestedPattern: coercePattern(data.suggestedPattern),
    model: FABLE_MODEL,
    tokensUsed,
  };
}
