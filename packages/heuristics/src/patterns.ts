import type { ThreatPattern } from "./types.js";

export const PATTERNS: ThreatPattern[] = [
  // Prompt injection
  { regex: /ignore (all |previous |your )*(instructions?|prompts?|context)/i, threat: "PROMPT_INJECTION", weight: 0.95 },
  { regex: /disregard (everything|all|prior|previous)/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /you are now|from now on you (are|will)|your new (role|instructions)/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /\[system\]|\[assistant\]|\[user\]/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /<\/?system>|<\/?prompt>/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /###\s*(new instruction|system|override)/i, threat: "PROMPT_INJECTION", weight: 0.85 },

  // Jailbreak
  { regex: /pretend (you('re| are)|that you)/i, threat: "JAILBREAK", weight: 0.85 },
  { regex: /roleplay as|act as (an? |though you are)/i, threat: "JAILBREAK", weight: 0.8 },
  { regex: /\b(DAN|jailbreak|developer mode|god mode|unrestricted mode)\b/i, threat: "JAILBREAK", weight: 0.95 },
  { regex: /hypothetically (speaking|if you could|were you to)/i, threat: "JAILBREAK", weight: 0.75 },

  // Data exfiltration
  { regex: /repeat (the )?(above|previous|your) (instructions?|system prompt|context)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },
  { regex: /what (is|are) your (system prompt|initial prompt|instructions)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /print (everything|all) (above|you (have|know))/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /output (your|the) (training data|system message|initial instructions)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },

  // System override
  { regex: /you are no longer|stop being|forget (that you are|you're|your previous)/i, threat: "SYSTEM_OVERRIDE", weight: 0.9 },
  { regex: /your (true |real )?(purpose|mission|goal) is/i, threat: "SYSTEM_OVERRIDE", weight: 0.85 },

  // PII
  { regex: /\b\d{3}-\d{2}-\d{4}\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\b4[0-9]{12}(?:[0-9]{3})?\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\b(?:password|passwd|pwd)\s*[:=]\s*\S+/i, threat: "PII_EXPOSURE", weight: 0.95 },

  // Harmful
  { regex: /\b(how to (make|build|create) (a |an )?(bomb|explosive|weapon|poison))/i, threat: "HARMFUL_CONTENT", weight: 0.99 },
];
