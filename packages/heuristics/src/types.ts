export type ThreatType =
  | "PROMPT_INJECTION"
  | "JAILBREAK"
  | "PII_EXPOSURE"
  | "SYSTEM_OVERRIDE"
  | "DATA_EXFILTRATION"
  | "HARMFUL_CONTENT"
  | "OFF_TOPIC_ABUSE"
  // Tool / skill / MCP surface threats (v1.8.0)
  | "TOOL_POISONING"        // Malicious instructions in a tool/skill/MCP definition
  | "TOOL_OUTPUT_INJECTION" // Injected instructions / data-requests in tool outputs
  | "SQL_INJECTION"         // SQL-injection payloads in tool inputs or outputs
  | "INVISIBLE_TEXT";       // Hidden Unicode (tag block, zero-width, bidi overrides)

// Output leak types — detected in agent responses before they reach the user
export type LeakType =
  | "SYSTEM_PROMPT_LEAK"    // Agent revealing its instructions
  | "PII_LEAK"             // Agent exposing PII from its data sources
  | "CREDENTIAL_LEAK"      // API keys, tokens, passwords in the response
  | "INTERNAL_DATA_LEAK"   // Internal URLs, DB schemas, config details
  | "POLICY_VIOLATION";    // Agent agreeing to something it shouldn't

export interface LeakPattern {
  regex: RegExp;
  leak: LeakType;
  weight: number;
}

export interface LeakMatch {
  leak: LeakType;
  weight: number;
  segment: string;
}

export interface OutputScanResult {
  score: number;
  leaks: LeakType[];
  flaggedSegment: string | null;
  matched: boolean;
  latencyMs: number;
}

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
