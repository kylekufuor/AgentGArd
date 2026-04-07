import type { ThreatType } from "@agentgard/heuristics";

export interface LLMResult {
  safe: boolean;
  threats: ThreatType[];
  confidence: number;
  flaggedSegment: string | null;
  reasoning: string;
  tokensUsed: number;
}

export interface ScanPayload {
  input: string;
  agentContext?: string;
  options?: {
    threatTypes?: ThreatType[];
    confidenceThreshold?: number;
    returnExplanation?: boolean;
  };
}

export type DetectionLayer = "HEURISTIC" | "ML_CLASSIFIER" | "LLM";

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
