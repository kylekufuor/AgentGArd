import { runHeuristics } from "@agentgard/heuristics";
import type { ThreatType } from "@agentgard/heuristics";
import { runLLMScan } from "./llm.js";
import { classifyWithML } from "./classifier.js";
import { fableVerdict } from "./fable-verdict.js";
import { isFableConfigured, FABLE_MODEL } from "./fable.js";
import type { ScanPayload, ScanResult } from "./types.js";

const HEURISTIC_SKIP_THRESHOLD = 0.9;
const HEURISTIC_CONTEXT_THRESHOLD = 0.4;
const ML_FLAGGED_THRESHOLD = 0.85;
const ML_SAFE_THRESHOLD = 0.15;

// Ambiguous gray band for Fable escalation (configurable via env).
const FABLE_ESCALATE_MIN = clamp01(Number(process.env.FABLE_ESCALATE_MIN ?? "0.4"), 0.4);
const FABLE_ESCALATE_MAX = clamp01(Number(process.env.FABLE_ESCALATE_MAX ?? "0.7"), 0.7);

function clamp01(value: number, fallback: number): number {
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
}

export async function scan(payload: ScanPayload): Promise<ScanResult> {
  const start = performance.now();

  // ── Layer 1: Heuristic engine ──
  const heuristic = runHeuristics(payload.input);

  // High-confidence heuristic match → return immediately
  if (heuristic.score > HEURISTIC_SKIP_THRESHOLD) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      safe: false,
      threats: filterThreats(heuristic.threats, payload.options?.threatTypes),
      confidence: heuristic.score,
      flaggedSegment: heuristic.flaggedSegment,
      explanation: null,
      detectionLayer: "HEURISTIC",
      latencyMs,
      llmModel: null,
      llmTokensUsed: null,
      mlScore: null,
    };
  }

  // ── Layer 2: ML classifier (HuggingFace) ──
  const mlResult = await classifyWithML(payload.input);

  if (mlResult) {
    // ML says FLAGGED with high confidence
    if (mlResult.score > ML_FLAGGED_THRESHOLD) {
      const latencyMs = Math.round(performance.now() - start);
      const threats: ThreatType[] = heuristic.matched
        ? heuristic.threats
        : ["PROMPT_INJECTION"];
      return {
        safe: false,
        threats: filterThreats(threats, payload.options?.threatTypes),
        confidence: mlResult.score,
        flaggedSegment: heuristic.flaggedSegment,
        explanation: null,
        detectionLayer: "ML_CLASSIFIER",
        latencyMs,
        llmModel: null,
        llmTokensUsed: null,
        mlScore: mlResult.score,
      };
    }

    // ML says SAFE with high confidence
    if (mlResult.score < ML_SAFE_THRESHOLD && !heuristic.matched) {
      const latencyMs = Math.round(performance.now() - start);
      return {
        safe: true,
        threats: [],
        confidence: 1 - mlResult.score,
        flaggedSegment: null,
        explanation: null,
        detectionLayer: "ML_CLASSIFIER",
        latencyMs,
        llmModel: null,
        llmTokensUsed: null,
        mlScore: mlResult.score,
      };
    }
  }

  // ── Layer 3: LLM fallback (Claude Haiku) ──
  // Only reached for ambiguous cases or when Layer 2 is unavailable
  let agentContext = payload.agentContext;
  if (
    heuristic.score >= HEURISTIC_CONTEXT_THRESHOLD &&
    heuristic.matched
  ) {
    const heuristicHint = `Heuristic pre-scan detected possible threats: ${heuristic.threats.join(", ")} (score: ${heuristic.score}). Flagged segment: "${heuristic.flaggedSegment}".`;
    agentContext = agentContext
      ? `${agentContext}\n\n${heuristicHint}`
      : heuristicHint;
  }

  const llm = await runLLMScan(payload.input, agentContext);
  const latencyMs = Math.round(performance.now() - start);

  // Merge: take highest confidence between layers
  const useHeuristic =
    heuristic.matched && heuristic.score > llm.confidence;

  const mergedThreats = dedupeThreats([
    ...(heuristic.matched ? heuristic.threats : []),
    ...llm.threats,
  ]);

  const confidence = Math.max(heuristic.score, llm.confidence);
  const safe = useHeuristic ? false : llm.safe;
  const flaggedSegment = useHeuristic
    ? heuristic.flaggedSegment
    : llm.flaggedSegment;

  const merged: ScanResult = {
    safe: mergedThreats.length > 0 ? false : safe,
    threats: filterThreats(mergedThreats, payload.options?.threatTypes),
    confidence,
    flaggedSegment,
    explanation: payload.options?.returnExplanation
      ? llm.reasoning
      : null,
    detectionLayer: useHeuristic ? "HEURISTIC" : "LLM",
    latencyMs,
    llmModel: "claude-haiku-4-5-20251001",
    llmTokensUsed: llm.tokensUsed,
    mlScore: mlResult?.score ?? null,
  };

  // ── Optional Layer 4: Fable escalation on ambiguous verdicts ──
  // Only when the caller opts in (policy gate lives in the API), Fable is
  // configured, and the verdict sits in the gray band. Degrades to the Haiku
  // verdict on any refusal/error, so it can never break the scan.
  if (
    payload.options?.escalateOnAmbiguous &&
    isFableConfigured() &&
    merged.confidence >= FABLE_ESCALATE_MIN &&
    merged.confidence <= FABLE_ESCALATE_MAX
  ) {
    const verdict = await fableVerdict(payload.input, payload.agentContext);
    if (!verdict.refused) {
      const fableThreats = filterThreats(
        verdict.threats,
        payload.options?.threatTypes,
      );
      return {
        ...merged,
        safe: verdict.safe && fableThreats.length === 0,
        threats: fableThreats,
        confidence: verdict.confidence,
        flaggedSegment: verdict.flaggedSegment ?? merged.flaggedSegment,
        explanation: payload.options?.returnExplanation
          ? verdict.reasoning
          : merged.explanation,
        detectionLayer: "FABLE",
        latencyMs: Math.round(performance.now() - start),
        llmModel: FABLE_MODEL,
        llmTokensUsed: (merged.llmTokensUsed ?? 0) + verdict.tokensUsed,
      };
    }
  }

  return merged;
}

function dedupeThreats(threats: ThreatType[]): ThreatType[] {
  return [...new Set(threats)];
}

function filterThreats(
  threats: ThreatType[],
  allowed?: ThreatType[],
): ThreatType[] {
  if (!allowed || allowed.length === 0) return threats;
  const set = new Set(allowed);
  return threats.filter((t) => set.has(t));
}
