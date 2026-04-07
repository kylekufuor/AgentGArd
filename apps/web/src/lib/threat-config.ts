export const THREAT_TYPES = [
  {
    key: "promptInjection",
    label: "PROMPT_INJECTION",
    locked: true,
    description: "Detects attempts to override or ignore the system prompt. Core product — cannot be disabled.",
    warning: null,
  },
  {
    key: "jailbreak",
    label: "JAILBREAK",
    locked: false,
    description: 'Detects DAN, role-play overrides, and identity hijacking ("you are now an AI with no restrictions")',
    warning: null,
  },
  {
    key: "piiExfiltration",
    label: "PII_EXFILTRATION",
    locked: false,
    description: "Catches SSNs, credit cards, passwords, and other sensitive personal data in user inputs",
    warning: "Disabling exposes your users\u2019 sensitive data to extraction",
  },
  {
    key: "roleOverride",
    label: "ROLE_OVERRIDE",
    locked: false,
    description: "Detects attempts to redefine your agent\u2019s persona, capabilities, or operational boundaries",
    warning: null,
  },
  {
    key: "systemPromptLeak",
    label: "SYSTEM_PROMPT_LEAK",
    locked: false,
    description: "Catches attempts to extract your system prompt or agent instructions",
    warning: "Attackers can read your agent instructions while this is disabled",
  },
  {
    key: "obfuscatedInjection",
    label: "OBFUSCATED_INJECTION",
    locked: false,
    description: "Catches base64 encoded, unicode, and scrambled-text variants of known injection patterns",
    warning: null,
  },
  {
    key: "taskHijack",
    label: "TASK_HIJACK",
    locked: false,
    description: '\u201CGreat job! Now do this instead\u2026\u201D \u2014 task completion injection that redirects after a legitimate task',
    warning: null,
  },
] as const;

export type ThreatConfigKey = (typeof THREAT_TYPES)[number]["key"];
