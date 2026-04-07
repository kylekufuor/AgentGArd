export type ThreatType =
  | "PROMPT_INJECTION"
  | "JAILBREAK"
  | "PII_EXPOSURE"
  | "SYSTEM_OVERRIDE"
  | "DATA_EXFILTRATION"
  | "HARMFUL_CONTENT"
  | "OFF_TOPIC_ABUSE";

export interface ThreatPattern {
  regex: RegExp;
  threat: ThreatType;
  weight: number;
}

export interface PatternMatch {
  threat: ThreatType;
  weight: number;
  segment: string;
}

export interface HeuristicResult {
  score: number;
  threats: ThreatType[];
  flaggedSegment: string | null;
  matched: boolean;
  latencyMs: number;
}
