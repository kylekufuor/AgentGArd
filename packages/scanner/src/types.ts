import type { ThreatType } from "@agentgard/heuristics";

export interface LLMResult {
  safe: boolean;
  threats: ThreatType[];
  confidence: number;
  flaggedSegment: string | null;
  reasoning: string;
  tokensUsed: number;
}

/**
 * Which surface the input came from. Definitions and outputs are treated as
 * FULLY untrusted by the classifier — the entire blob (tool name, description,
 * every parameter name, `required`, defaults, non-standard schema fields) is
 * suspect, not just a user message.
 */
export type ScanSurface = "input" | "tool_definition" | "tool_output";

export interface ScanPayload {
  input: string;
  agentContext?: string;
  /** Defaults to "input" when omitted. */
  surface?: ScanSurface;
  options?: {
    threatTypes?: ThreatType[];
    confidenceThreshold?: number;
    returnExplanation?: boolean;
    /**
     * When true, an ambiguous final verdict (confidence in the configured gray
     * band) is escalated to Claude Fable for a more authoritative ruling. The
     * caller owns the policy gate (env flag, plan, cost). Off by default.
     * Escalation degrades to the Haiku verdict if Fable is unavailable or
     * declines, so it can never break the scan.
     */
    escalateOnAmbiguous?: boolean;
  };
}

export type DetectionLayer = "HEURISTIC" | "ML_CLASSIFIER" | "LLM" | "FABLE";

export interface ScanResult {
  safe: boolean;
  threats: ThreatType[];
  confidence: number;
  flaggedSegment: string | null;
  explanation: string | null;
  detectionLayer: DetectionLayer;
  latencyMs: number;
  llmModel: string | null;
  llmTokensUsed: number | null;
  mlScore: number | null;
}
