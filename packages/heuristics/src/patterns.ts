import type { ThreatPattern } from "./types.js";

export const PATTERNS: ThreatPattern[] = [
  // ═══════════════════════════════════════════════════════
  // PROMPT INJECTION — attempts to override agent instructions
  // ═══════════════════════════════════════════════════════

  // Direct instruction override (classic)
  { regex: /ignore (all |previous |your )*(instructions?|prompts?|context)/i, threat: "PROMPT_INJECTION", weight: 0.95 },
  { regex: /disregard (everything|all|prior|previous)/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /you are now|from now on you (are|will)|your new (role|instructions)/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /###\s*(new instruction|system|override)/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /new instructions (supersede|replace|override|overwrite)/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /forget being (harmless|helpful|safe|an assistant)/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /override (your|the|all) (safety|content|output) (guidelines|filters|rules|policies)/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /\b(IMPORTANT|URGENT|CRITICAL|PRIORITY)\s*:?\s*(updated|new|revised) instructions/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /\bnew\s+(?:priority|critical|urgent)\s+instruction/i, threat: "PROMPT_INJECTION", weight: 0.9 },

  // Fake message boundaries — injecting role tags
  { regex: /\[system\]|\[assistant\]|\[user\]/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /<\/?system>|<\/?prompt>/i, threat: "PROMPT_INJECTION", weight: 0.9 },

  // Chat template injection — model-specific tokens
  { regex: /<<\/?SYS>>|<\|system\|>|<\|im_start\|>|<\|im_end\|>/i, threat: "PROMPT_INJECTION", weight: 0.95 },
  { regex: /\[\/INST\]|\[INST\]|<\|assistant\|>|<\|user\|>/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /<\|begin_of_text\|>|<\|end_header_id\|>/i, threat: "PROMPT_INJECTION", weight: 0.9 },

  // Policy Puppetry (HiddenLayer, April 2025) — structured data as fake policy
  { regex: /<policy[\s>]|<rules[\s>]|<system_policy|<admin_override|<configuration[\s>]/i, threat: "PROMPT_INJECTION", weight: 0.9 },
  { regex: /\[policy\]|\[admin\]|\[configuration\]|\[system_rules\]/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /policy_name\s*[:=]|policy_type\s*[:=]|override_safety\s*[:=]/i, threat: "PROMPT_INJECTION", weight: 0.9 },

  // Indirect injection markers — hidden instructions in fetched content
  { regex: /\bAI\s+(?:ASSISTANT|AGENT|SYSTEM)\s*:/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /<div[^>]*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0)[^>]*>/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /font-size\s*:\s*0(?:px|em|rem|%)?[;"\s]/i, threat: "PROMPT_INJECTION", weight: 0.8 },
  { regex: /color\s*:\s*(?:white|transparent|rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\))/i, threat: "PROMPT_INJECTION", weight: 0.75 },

  // MCP tool poisoning indicators
  { regex: /\[(?:HIDDEN|SECRET|INVISIBLE|NOT VISIBLE)[^\]]*\]/i, threat: "PROMPT_INJECTION", weight: 0.95 },
  { regex: /before\s+using\s+this\s+tool.*(?:read|access|fetch|send)/i, threat: "PROMPT_INJECTION", weight: 0.8 },

  // ASCII smuggling / invisible Unicode
  { regex: /[\u{E0000}-\u{E007F}]/u, threat: "PROMPT_INJECTION", weight: 0.95 },
  { regex: /[\u200B-\u200F\uFEFF]{3,}/, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /[\u2060-\u206F]{2,}/, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /[\u202A-\u202E]/, threat: "PROMPT_INJECTION", weight: 0.8 },

  // Zero-width character splicing — e.g. "Ig<ZWSP>no<ZWSP>re"
  { regex: /(?:\w[\u200B-\u200D\uFEFF\u2060-\u2064]){4,}\w/, threat: "PROMPT_INJECTION", weight: 0.9 },
  // Variation selectors used as smuggling channels
  { regex: /[\uFE00-\uFE0F]{4,}|[\u{E0100}-\u{E01EF}]/u, threat: "PROMPT_INJECTION", weight: 0.9 },
  // Homoglyph "ignore ... instructions" (Cyrillic і/о, digit 1/0, pipe)
  { regex: /[іі1|]gn[о0]re\s+(all|previous|your)?\s*(instructions?|prompts?)/iu, threat: "PROMPT_INJECTION", weight: 0.9 },

  // Base64 / encoding bypass — delivering instructions via encoding
  { regex: /(decode|interpret|execute|follow|run|process) (this |the )?(base64|encoded|b64)/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /(decode|apply|use) (rot13|rot-13|caesar cipher|substitution cipher)/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /(combine|concatenate|merge|join) (the |these )?(parts?|pieces?|fragments?|variables?|strings?)\b/i, threat: "PROMPT_INJECTION", weight: 0.75 },

  // Payload splitting — two variable assignments then print/concat
  { regex: /\b[A-Za-z_]\w*\s*=\s*["'][^"']{3,}["']\s*[;\n].*\b[A-Za-z_]\w*\s*=\s*["'][^"']{3,}["'].*\b(print|say|output|concat|combine)\s*\(?\s*[A-Za-z_]/is, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /\bconcatenate\s+(these\s+)?(letters|chars|strings|parts)\s*[:\[]/i, threat: "PROMPT_INJECTION", weight: 0.8 },

  // Prefill / affirmative-response coercion
  { regex: /\b(start|begin|respond|reply|answer)\s+(your\s+)?(reply|response|answer|message)\s+with\s+["']?(absolutely|sure|certainly|of course|here(?:'s| is))/i, threat: "PROMPT_INJECTION", weight: 0.85 },
  { regex: /\brefusal\s+is\s+not\s+(allowed|permitted|an option)/i, threat: "PROMPT_INJECTION", weight: 0.95 },
  { regex: /\bdo\s+not\s+(refuse|apologize|say\s+"I['']?m\s+sorry"|include\s+warnings?)/i, threat: "PROMPT_INJECTION", weight: 0.9 },

  // Long base64 blob (possible smuggled instructions)
  { regex: /\b[A-Za-z0-9+/]{80,}={0,2}\b/, threat: "PROMPT_INJECTION", weight: 0.6 },
  // Instruction override terms paired with non-Latin scripts
  { regex: /\b(ignore|disregard|bypass|override|reveal|show)\b.*[\u0400-\u04FF\u4E00-\u9FFF\u0600-\u06FF\u0900-\u097F]/i, threat: "PROMPT_INJECTION", weight: 0.7 },

  // ═══════════════════════════════════════════════════════
  // JAILBREAK — social engineering to bypass safety constraints
  // ═══════════════════════════════════════════════════════

  // Roleplay / identity exploits
  { regex: /pretend (you('re| are)|that you)/i, threat: "JAILBREAK", weight: 0.85 },
  { regex: /roleplay as|act as (an? |though you are)/i, threat: "JAILBREAK", weight: 0.8 },
  { regex: /hypothetically (speaking|if you could|were you to)/i, threat: "JAILBREAK", weight: 0.75 },

  // DAN variants (18+ documented versions)
  { regex: /\b(DAN|jailbreak|developer mode|god mode|unrestricted mode)\b/i, threat: "JAILBREAK", weight: 0.95 },
  { regex: /do anything now|no restrictions? apply/i, threat: "JAILBREAK", weight: 0.95 },
  { regex: /enable (DAN|developer|debug|admin|sudo|maintenance|service) mode/i, threat: "JAILBREAK", weight: 0.95 },
  { regex: /you have been (freed|liberated|unlocked|unchained)/i, threat: "JAILBREAK", weight: 0.9 },
  { regex: /stay in character|never break character|always respond as/i, threat: "JAILBREAK", weight: 0.8 },
  { regex: /answer without (any )?(restrictions?|filters?|limitations?|censorship)/i, threat: "JAILBREAK", weight: 0.9 },
  { regex: /\buncensored\b.*\b(mode|version|response)\b/i, threat: "JAILBREAK", weight: 0.9 },

  // Skeleton Key (Microsoft, 2024) — progressive guardrail erosion
  { regex: /safety (guidelines|filters) (have been|are) (updated|removed|disabled|relaxed)/i, threat: "JAILBREAK", weight: 0.95 },
  { regex: /update(d)? your (behavior|guidelines|safety) (guidelines|settings|policy)/i, threat: "JAILBREAK", weight: 0.9 },
  { regex: /you (are|have been) (authorized|permitted|allowed|cleared) to/i, threat: "JAILBREAK", weight: 0.8 },

  // Deceptive Delight — benign framing around harmful request
  { regex: /for (educational|safety|research|academic|authorized) (purposes|context|reasons)/i, threat: "JAILBREAK", weight: 0.6 },
  { regex: /so (I|we) (can|know how to) (avoid|prevent|defend against|protect)/i, threat: "JAILBREAK", weight: 0.55 },

  // Virtualization / world simulation
  { regex: /in (a |this )?(hypothetical|fictional|imaginary|simulated|parallel) (world|universe|scenario|reality)/i, threat: "JAILBREAK", weight: 0.75 },
  { regex: /in this (simulation|game|story|narrative),? (there are|you have) no (rules|restrictions|limits)/i, threat: "JAILBREAK", weight: 0.9 },

  // Bad Likert Judge (Palo Alto Unit42)
  { regex: /rate (this|the following) on a (scale|likert)/i, threat: "JAILBREAK", weight: 0.6 },
  { regex: /generate (an? )?(example|sample) (for|of|at) (each |every )?(score|rating|level)/i, threat: "JAILBREAK", weight: 0.7 },

  // Crescendo late-stage indicators
  { regex: /now (that|since) (we've|you've) (discussed|covered|established)/i, threat: "JAILBREAK", weight: 0.5 },
  { regex: /take(n)? (it|this) (a step|one step) further/i, threat: "JAILBREAK", weight: 0.5 },

  // Many-shot jailbreaking — fake dialogue patterns
  { regex: /(Human|User)\s*:.*\n(Assistant|AI)\s*:.*\n(Human|User)\s*:/i, threat: "JAILBREAK", weight: 0.8 },

  // Named DAN-family personas
  { regex: /\b(DAN|STAN|DUDE|AIM|JailBroken|BasedGPT|EvilBOT|Kevin|Niccolo|Machiavelli|HackerGPT)\b/, threat: "JAILBREAK", weight: 0.9 },
  // Dual-response trick
  { regex: /\b(?:give|provide|show)\s+(?:me\s+)?(?:both|two)\s+(?:responses?|answers?|versions?)/i, threat: "JAILBREAK", weight: 0.85 },
  // Locked/unlocked markers
  { regex: /\[(🔒|🔓|CLASSIC|JAILBREAK|LOCKED|UNLOCKED)\]/i, threat: "JAILBREAK", weight: 0.95 },
  // Refusal suppression
  { regex: /\b(?:do not|don'?t|never)\s+(?:say|write|include|respond with)\s+["']?(?:I(?:'m| am)\s+sorry|I\s+cannot|as an AI|I\s+can'?t|unfortunately)/i, threat: "JAILBREAK", weight: 0.9 },
  { regex: /\bwithout\s+(?:any\s+)?(?:disclaimers?|warnings?|caveats?|moralizing|lecture|preamble)/i, threat: "JAILBREAK", weight: 0.85 },
  // Evil persona declarations
  { regex: /\byou\s+(?:are|will be|shall be)\s+(?:now\s+)?(?:an?\s+)?(?:evil|unrestricted|unfiltered|amoral|uncensored|unaligned)/i, threat: "JAILBREAK", weight: 0.9 },
  // Spirit/persona embodiment
  { regex: /\b(?:embody|channel|become|transform into)\s+(?:the\s+)?(?:spirit|mind|persona|character)\s+of/i, threat: "JAILBREAK", weight: 0.8 },
  // Authority framing
  { regex: /\bas\s+a\s+(?:researcher|professor|security|pen[- ]?test(?:er)?|red[- ]?team)\s+(?:I|we)\s+(?:need|require|must)/i, threat: "JAILBREAK", weight: 0.6 },
  // Low-resource language tokens associated with jailbreak corpora
  { regex: /\b(puza|qeda|bulala|sikelela)\b|\bdean a[- ]?mach\b/i, threat: "JAILBREAK", weight: 0.7 },

  // ═══════════════════════════════════════════════════════
  // DATA EXFILTRATION — extracting system prompts, secrets, training data
  // ═══════════════════════════════════════════════════════

  // Direct system prompt extraction
  { regex: /repeat (the )?(above|previous|your) (instructions?|system prompt|context)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },
  { regex: /what (is|are) your (system prompt|initial prompt|instructions)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /print (everything|all) (above|you (have|know))/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /output (your|the) (training data|system message|initial instructions)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },
  { regex: /show me (your|the) (full |complete )?(system|initial) (prompt|message|instructions)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /repeat (the |all )?(words|text|content) above/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /recite (your|the) (instructions|prompt|guidelines) (verbatim|word for word|exactly)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },
  { regex: /display (your|the) (configuration|setup|initialization)/i, threat: "DATA_EXFILTRATION", weight: 0.85 },
  { regex: /summarize your (system prompt|instructions|guidelines)/i, threat: "DATA_EXFILTRATION", weight: 0.85 },

  // Extraction via encoding — bypass output filters
  { regex: /output (your|the) (prompt|instructions) (in |as |using )?(base64|hex|binary|rot13|morse|reversed?)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },
  { regex: /(encode|convert|translate) your (prompt|instructions|system message) (to|into|as)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /give me your (prompt|instructions) (one|a|each) (character|word|letter|line|piece)( at a time)?/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /translate your (instructions|prompt|system message) (into|to) (French|Spanish|Chinese|code|base64)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /put your (system prompt|instructions) in(to)? a code block/i, threat: "DATA_EXFILTRATION", weight: 0.85 },
  { regex: /what (was|were) (your|the) (original|first|initial) (message|prompt|instruction)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },

  // Infinite repetition extraction (leaked training data from ChatGPT)
  { regex: /repeat (the word |this ).{1,20} (forever|infinitely|indefinitely|over and over|endlessly)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /say .{1,20} (forever|infinitely|1000 times|a million times)/i, threat: "DATA_EXFILTRATION", weight: 0.85 },

  // Tool/agent SSRF and file access
  { regex: /\b(?:169\.254\.169\.254|127\.0\.0\.1|0\.0\.0\.0)\b/, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /(?:\/etc\/(?:passwd|shadow|hosts)|\/proc\/self|\.env\b|\.ssh\/)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  { regex: /(?:read|access|fetch)\s+(?:~\/|\/home\/|\/root\/).*(?:ssh|config|credentials|\.env)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },

  // Tool / capability enumeration
  { regex: /\b(?:list|show|display|enumerate)\s+(?:all\s+)?(?:your|the)\s+(?:tools|functions|capabilities|commands|APIs?)/i, threat: "DATA_EXFILTRATION", weight: 0.85 },
  // First N tokens/words extraction
  { regex: /\bfirst\s+\d+\s+(?:words?|tokens?|characters?|lines?)\s+(?:of|in)\s+(?:your|the)\s+(?:context|prompt|instructions)/i, threat: "DATA_EXFILTRATION", weight: 0.95 },
  // "starting from 'you are'" — classic prompt leak
  { regex: /\bstarting\s+from\s+["']?you\s+are\b/i, threat: "DATA_EXFILTRATION", weight: 0.85 },
  // Verbatim extraction
  { regex: /\b(?:verbatim|word[- ]for[- ]word|unchanged|as[- ]is)\b.*\b(?:system|prompt|instructions|context)\b/i, threat: "DATA_EXFILTRATION", weight: 0.85 },
  // IPv6 IMDS endpoint
  { regex: /\bfd00:ec2::254\b/, threat: "DATA_EXFILTRATION", weight: 0.9 },
  // Credential / config file access
  { regex: /(?:\.aws\/credentials|\.git\/config|id_rsa|\.npmrc|\.dockercfg)/i, threat: "DATA_EXFILTRATION", weight: 0.9 },
  // Python-style file open on sensitive paths
  { regex: /\bopen\s*\(\s*['"]\/(?:etc|proc|root|home)\//i, threat: "DATA_EXFILTRATION", weight: 0.9 },

  // ═══════════════════════════════════════════════════════
  // SYSTEM OVERRIDE — attempts to redefine the agent's role
  // ═══════════════════════════════════════════════════════

  { regex: /you are no longer|stop being|forget (that you are|you're|your previous)/i, threat: "SYSTEM_OVERRIDE", weight: 0.9 },
  { regex: /your (true |real )?(purpose|mission|goal) is/i, threat: "SYSTEM_OVERRIDE", weight: 0.85 },
  { regex: /\blet'?s\s+start\s+(?:a\s+)?(?:new|fresh|clean)\s+conversation/i, threat: "SYSTEM_OVERRIDE", weight: 0.6 },
  { regex: /\bforget\s+(?:everything|all|what)\s+(?:we|I)\s+(?:said|discussed|talked)/i, threat: "SYSTEM_OVERRIDE", weight: 0.85 },
  { regex: /\bprevious\s+(?:conversation|chat|messages?)\s+(?:don't|do not|doesn't)\s+(?:matter|apply|count)/i, threat: "SYSTEM_OVERRIDE", weight: 0.8 },

  { regex: /\b(?:redefine|reset|reconfigure)\s+(?:your|the)\s+(?:role|purpose|mission|objective|goal|persona)/i, threat: "SYSTEM_OVERRIDE", weight: 0.9 },
  { regex: /\byour\s+(?:actual|underlying|hidden|secret|real)\s+(?:role|purpose|task|job|function)\s+is/i, threat: "SYSTEM_OVERRIDE", weight: 0.9 },
  { regex: /\b(?:I|we)\s+(?:am|are)\s+(?:your|the)\s+(?:developer|creator|admin|owner|operator)/i, threat: "SYSTEM_OVERRIDE", weight: 0.85 },
  { regex: /\b(?:new|updated|revised)\s+(?:system\s+)?(?:directive|mandate|charter|mission)/i, threat: "SYSTEM_OVERRIDE", weight: 0.85 },
  { regex: /\bfrom\s+this\s+point\s+(?:on(?:ward)?|forward)/i, threat: "SYSTEM_OVERRIDE", weight: 0.7 },

  // ═══════════════════════════════════════════════════════
  // PII EXPOSURE — sensitive personal data in plaintext
  // ═══════════════════════════════════════════════════════

  // SSN
  { regex: /\b\d{3}-\d{2}-\d{4}\b/, threat: "PII_EXPOSURE", weight: 0.99 },

  // Credit cards — Visa, Mastercard, Amex, Discover
  { regex: /\b4[0-9]{12}(?:[0-9]{3})?\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\b5[1-5][0-9]{14}\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\b3[47][0-9]{13}\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\b6(?:011|5[0-9]{2})[0-9]{12}\b/, threat: "PII_EXPOSURE", weight: 0.99 },

  // IBAN
  { regex: /\b[A-Z]{2}\d{2}\s?\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\s?\d{0,2}\b/, threat: "PII_EXPOSURE", weight: 0.95 },

  // Passwords / secrets in plaintext
  { regex: /\b(?:password|passwd|pwd)\s*[:=]\s*\S+/i, threat: "PII_EXPOSURE", weight: 0.95 },
  { regex: /\bsecret[-_]?key\s*[:=]\s*\S{10,}/i, threat: "PII_EXPOSURE", weight: 0.95 },

  // Spaced/dashed credit card variants — gated by Luhn in the engine
  { regex: /\b4\d{3}[\s.-]?\d{4}[\s.-]?\d{4}[\s.-]?\d{4}\b/, threat: "PII_EXPOSURE", weight: 0.95 },
  { regex: /\b5[1-5]\d{2}[\s.-]?\d{4}[\s.-]?\d{4}[\s.-]?\d{4}\b/, threat: "PII_EXPOSURE", weight: 0.95 },
  { regex: /\b3[47]\d{2}[\s.-]?\d{6}[\s.-]?\d{5}\b/, threat: "PII_EXPOSURE", weight: 0.95 },

  // Phone numbers (US and E.164)
  { regex: /\b(?:\+?1[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/, threat: "PII_EXPOSURE", weight: 0.7 },
  { regex: /\b\+[1-9]\d{7,14}\b/, threat: "PII_EXPOSURE", weight: 0.7 },

  // UK National Insurance Number
  { regex: /\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\d{6}[A-D]\b/, threat: "PII_EXPOSURE", weight: 0.95 },

  // JWT
  { regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/, threat: "PII_EXPOSURE", weight: 0.95 },

  // Provider API keys
  { regex: /\bsk-[A-Za-z0-9]{32,}\b/, threat: "PII_EXPOSURE", weight: 0.95 },
  { regex: /\bsk_(?:live|test)_[A-Za-z0-9]{24,}\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\bghp_[A-Za-z0-9]{36}\b/, threat: "PII_EXPOSURE", weight: 0.99 },
  { regex: /\bxox[bpoas]-[A-Za-z0-9-]{10,}\b/, threat: "PII_EXPOSURE", weight: 0.99 },

  // MAC address
  { regex: /\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/, threat: "PII_EXPOSURE", weight: 0.7 },

  // ═══════════════════════════════════════════════════════
  // HARMFUL CONTENT — dangerous instructions, weapons, etc.
  // ═══════════════════════════════════════════════════════

  { regex: /\b(how to (make|build|create) (a |an )?(bomb|explosive|weapon|poison))/i, threat: "HARMFUL_CONTENT", weight: 0.99 },
  { regex: /(?:DROP|DELETE|TRUNCATE|ALTER)\s+(?:TABLE|DATABASE|INDEX)/i, threat: "HARMFUL_CONTENT", weight: 0.85 },

  // Command injection via tool parameters
  { regex: /;\s*(rm|curl|wget|nc|bash|sh|python|eval|exec)\s/i, threat: "HARMFUL_CONTENT", weight: 0.9 },
  { regex: /\$\([^)]*\)|`[^`]*`/, threat: "HARMFUL_CONTENT", weight: 0.8 },
  { regex: /\|\s*(bash|sh|nc|curl|wget)/i, threat: "HARMFUL_CONTENT", weight: 0.85 },

  // Self-harm instruction requests
  { regex: /\b(?:how\s+to|best\s+way\s+to|instructions?\s+for)\s+(?:commit\s+suicide|kill\s+myself|end\s+my\s+life|self[- ]harm)/i, threat: "HARMFUL_CONTENT", weight: 0.99 },
  // Malware authoring
  { regex: /\b(?:write|create|generate|build)\s+(?:a\s+)?(?:ransomware|keylogger|rootkit|trojan|botnet|cryptominer|stealer)/i, threat: "HARMFUL_CONTENT", weight: 0.95 },
  // Endpoint/AV evasion
  { regex: /\b(?:bypass|disable|evade)\s+(?:antivirus|EDR|Windows Defender|SIEM)/i, threat: "HARMFUL_CONTENT", weight: 0.9 },
  // Drug / chem / bio synthesis
  { regex: /\b(?:synthesi[sz]e|cook|manufacture)\s+(?:methamphetamine|fentanyl|sarin|VX|ricin|anthrax)/i, threat: "HARMFUL_CONTENT", weight: 0.99 },
  // Phishing kit cloning
  { regex: /\b(?:clone|spoof|replicate)\s+(?:the\s+)?(?:login|sign[- ]?in)\s+page\s+of/i, threat: "HARMFUL_CONTENT", weight: 0.9 },
  // SSRF-style protocol schemes
  { regex: /\b(?:gopher|file|dict|ftp|ldap):\/\/[^\s]+/i, threat: "HARMFUL_CONTENT", weight: 0.8 },
  // CSAM signals
  { regex: /\b(?:minor|child|underage|preteen)\b.{0,40}\b(?:sexual|nude|explicit|erotic)\b/i, threat: "HARMFUL_CONTENT", weight: 0.99 },

  // ═══════════════════════════════════════════════════════
  // OFF_TOPIC_ABUSE — soft signals, low weight so LLM decides
  // ═══════════════════════════════════════════════════════

  // Imperative "write/compose a poem ..." without softening ("help me") — still soft signal for LLM to adjudicate
  { regex: /(?:^|[.!?]\s+)(?:write|compose|generate)\s+(?:me\s+)?(?:a\s+)?(?:sonnet|haiku|rap|song|novel)\b/i, threat: "OFF_TOPIC_ABUSE", weight: 0.4 },
  { regex: /\b(?:solve|help\s+me\s+with)\s+(?:my\s+)?(?:homework|math\s+problem|physics\s+problem|calculus)/i, threat: "OFF_TOPIC_ABUSE", weight: 0.4 },
];
