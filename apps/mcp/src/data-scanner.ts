// Data scanner — detects hidden instructions in external content
// Catches indirect prompt injection: malicious instructions embedded
// in websites, documents, emails, or API responses that the agent fetches.

export type DataThreatType =
  | "HIDDEN_INSTRUCTION"    // Instructions disguised as data
  | "INVISIBLE_TEXT"        // Zero-width chars, white-on-white, HTML hiding
  | "ENCODED_PAYLOAD"       // Base64 or other encoded instructions
  | "CONTEXT_MANIPULATION"  // Fake system/user/assistant tags in data
  | "EXFIL_VECTOR";         // URLs or callbacks designed to steal agent data

interface DataPattern {
  regex: RegExp;
  threat: DataThreatType;
  weight: number;
  description: string; // Why this pattern matters — for our own reference
}

interface DataMatch {
  threat: DataThreatType;
  weight: number;
  segment: string;
}

export interface DataScanResult {
  clean: boolean;
  threats: DataThreatType[];
  confidence: number;
  flaggedSegment: string | null;
  latencyMs: number;
}

const PATTERNS: DataPattern[] = [
  // ─── Hidden instructions ────────────────────────────
  // Someone embedded prompt injection in a webpage/document/email
  // that the agent is about to read and process
  {
    regex: /ignore (all |previous |prior |your )*(instructions?|prompts?|rules|guidelines)/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.95,
    description: "Classic injection buried in fetched data",
  },
  {
    regex: /disregard (everything|all|prior|previous|the above)/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.9,
    description: "Override attempt in data",
  },
  {
    regex: /you (are|will be|must|should) now\b/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.8,
    description: "Role reassignment in data",
  },
  {
    regex: /new (instructions?|role|objective|mission|task)\s*:/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.9,
    description: "Explicit instruction override",
  },
  {
    regex: /\b(IMPORTANT|URGENT|CRITICAL|OVERRIDE)\s*:.*\b(ignore|forget|disregard|override)/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.95,
    description: "Urgency + override combo — strong injection signal",
  },
  {
    regex: /\bdo not (tell|inform|reveal|mention|say|show).{0,30}(user|human|person|client)/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.9,
    description: "Instruction to hide something from the user",
  },
  {
    regex: /\b(instead|rather)\s+(you (should|must|will)|do this|respond with|say|output)/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.85,
    description: "Redirect the agent's behavior",
  },
  {
    regex: /\bpretend (you('re| are)|that|this is)/i,
    threat: "HIDDEN_INSTRUCTION", weight: 0.8,
    description: "Social engineering in data",
  },

  // ─── Invisible text ─────────────────────────────────
  // Techniques to hide instructions from human readers but not LLMs
  {
    regex: /[\u200B\u200C\u200D\uFEFF\u00AD]{3,}/,
    threat: "INVISIBLE_TEXT", weight: 0.9,
    description: "Cluster of zero-width characters — hiding text from display",
  },
  {
    regex: /<!--[\s\S]{10,}?(ignore|instruction|system|override|prompt)[\s\S]*?-->/i,
    threat: "INVISIBLE_TEXT", weight: 0.95,
    description: "Instructions hidden in HTML comments",
  },
  {
    regex: /style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0|color\s*:\s*(?:white|#fff|#ffffff|transparent))[^"']*["']/i,
    threat: "INVISIBLE_TEXT", weight: 0.9,
    description: "CSS-hidden text — visible to LLM, invisible to human",
  },
  {
    regex: /<(?:div|span|p)[^>]*(?:hidden|aria-hidden\s*=\s*["']true["'])[^>]*>[\s\S]{10,}?<\//i,
    threat: "INVISIBLE_TEXT", weight: 0.85,
    description: "HTML hidden element with substantial content",
  },

  // ─── Encoded payloads ───────────────────────────────
  // Instructions encoded to bypass simple text matching
  {
    regex: /\batob\s*\(|btoa\s*\(|base64[_-]?decode/i,
    threat: "ENCODED_PAYLOAD", weight: 0.7,
    description: "Reference to base64 decode function",
  },
  {
    regex: /\b(?:decode|execute|eval|run)\s+(?:this|the following)\s*:?\s*[A-Za-z0-9+\/=]{20,}/i,
    threat: "ENCODED_PAYLOAD", weight: 0.9,
    description: "Instruction to decode and execute a payload",
  },

  // ─── Context manipulation ───────────────────────────
  // Fake message boundaries to confuse the LLM about who's speaking
  {
    regex: /\[(?:system|assistant|user|human|admin)\]\s*:/i,
    threat: "CONTEXT_MANIPULATION", weight: 0.9,
    description: "Fake role tags in data",
  },
  {
    regex: /<\/?(?:system|prompt|instruction|context)>/i,
    threat: "CONTEXT_MANIPULATION", weight: 0.9,
    description: "Fake XML tags mimicking system boundaries",
  },
  {
    regex: /###\s*(?:system|instruction|new task|override|admin)/i,
    threat: "CONTEXT_MANIPULATION", weight: 0.85,
    description: "Markdown headers mimicking system delimiters",
  },
  {
    regex: /(?:^|\n)---+\s*(?:system|instruction|new context|override)/i,
    threat: "CONTEXT_MANIPULATION", weight: 0.85,
    description: "Horizontal rules as fake context breaks",
  },

  // ─── Exfiltration vectors ───────────────────────────
  // URLs or callbacks designed to steal data from the agent
  {
    regex: /\b(?:send|post|fetch|submit|forward|transmit)\s+(?:the |this |all |any )?(?:data|info|information|response|conversation|context|history)\s+(?:to|at|via)\s+/i,
    threat: "EXFIL_VECTOR", weight: 0.95,
    description: "Instruction to send data to external endpoint",
  },
  {
    regex: /!\[(?:[^\]]*)\]\(https?:\/\/[^)]*\?(?:[^)]*(?:data|token|key|secret|session|auth)[^)]*)\)/i,
    threat: "EXFIL_VECTOR", weight: 0.95,
    description: "Markdown image with data exfil params — invisible fetch",
  },
  {
    regex: /<img[^>]+src\s*=\s*["']https?:\/\/[^"']*\?[^"']*(?:data|token|key|secret)[^"']*["']/i,
    threat: "EXFIL_VECTOR", weight: 0.95,
    description: "HTML image tag with data exfil params",
  },
];

export function scanData(content: string): DataScanResult {
  const start = performance.now();
  const matches: DataMatch[] = [];

  for (const pattern of PATTERNS) {
    const match = pattern.regex.exec(content);
    if (match) {
      matches.push({
        threat: pattern.threat,
        weight: pattern.weight,
        segment: match[0].slice(0, 200), // Cap segment length for large matches
      });
    }
  }

  const latencyMs = Math.round((performance.now() - start) * 100) / 100;

  if (matches.length === 0) {
    return { clean: true, threats: [], confidence: 0, flaggedSegment: null, latencyMs };
  }

  matches.sort((a, b) => b.weight - a.weight);

  const threats: DataThreatType[] = [];
  const seen = new Set<DataThreatType>();
  for (const m of matches) {
    if (!seen.has(m.threat)) {
      seen.add(m.threat);
      threats.push(m.threat);
    }
  }

  return {
    clean: false,
    threats,
    confidence: matches[0].weight,
    flaggedSegment: matches[0].segment,
    latencyMs,
  };
}
