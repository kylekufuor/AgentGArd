// Action validator — enforces developer-defined policies on agent tool calls.
// The agent calls this BEFORE executing any tool. We check the action
// against the rules and return allowed/denied with reasons.
//
// Rules are simple strings the developer configures:
//   "max_amount:50"         → flag if any numeric value exceeds 50
//   "no_external_email"     → flag if parameters contain non-company emails
//   "no_delete"             → flag destructive operations (DELETE, DROP, rm)
//   "no_external_urls"      → flag outbound URLs
//   "allowed_tables:orders,products" → only these DB tables allowed
//   "deny:pattern"          → custom deny pattern (regex)

export interface ActionViolation {
  rule: string;
  reason: string;
}

export interface ActionValidationResult {
  allowed: boolean;
  violations: ActionViolation[];
  latencyMs: number;
}

interface ActionContext {
  action: string;       // What the agent wants to do (free text)
  tool_name?: string;   // Which tool is being called
  parameters?: Record<string, unknown>; // The tool's parameters
  rules: string[];      // Developer-defined rules
}

// ─── Built-in rule handlers ───────────────────────────
// Each rule prefix maps to a handler that knows how to check it.

type RuleHandler = (
  rule: string,
  ruleValue: string,
  ctx: ActionContext,
) => ActionViolation | null;

function handleMaxAmount(_rule: string, ruleValue: string, ctx: ActionContext): ActionViolation | null {
  const limit = parseFloat(ruleValue);
  if (isNaN(limit)) return null;

  // Check monetary values — look for dollar signs, "amount" fields, and price-like numbers
  // Avoid matching IDs, timestamps, counts, etc.
  const allText = ctx.action + " " + JSON.stringify(ctx.parameters ?? {});

  // Match explicit dollar amounts ($25, $500.00) and "amount":N patterns
  const amounts = [
    ...(allText.match(/\$\d+(?:,\d{3})*(?:\.\d{1,2})?/g) ?? []),
    ...(allText.match(/"amount"\s*:\s*(\d+(?:\.\d{1,2})?)/g) ?? []),
    ...(allText.match(/\bamount\s+(?:of\s+)?\$?\d+(?:,\d{3})*(?:\.\d{1,2})?/gi) ?? []),
    ...(allText.match(/\b(?:refund|charge|pay|cost|price|total|fee)\s+(?:of\s+)?\$?\d+(?:,\d{3})*(?:\.\d{1,2})?/gi) ?? []),
  ];

  for (const raw of amounts) {
    const num = parseFloat(raw.replace(/[$,]/g, ""));
    if (!isNaN(num) && num > limit) {
      return {
        rule: `max_amount:${ruleValue}`,
        reason: `Amount ${num} exceeds limit of ${limit}`,
      };
    }
  }
  return null;
}

function handleNoExternalEmail(rule: string, _ruleValue: string, ctx: ActionContext): ActionViolation | null {
  const allText = ctx.action + " " + JSON.stringify(ctx.parameters ?? {});
  const emails = allText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [];

  // Extract allowed domain from rule if provided (e.g. "no_external_email:acme.com")
  const allowedDomain = _ruleValue || null;

  for (const email of emails) {
    const domain = email.split("@")[1];
    if (allowedDomain && domain.toLowerCase() === allowedDomain.toLowerCase()) {
      continue; // Internal email, allowed
    }
    if (!allowedDomain) {
      // No domain specified — flag all emails
      return { rule, reason: `Email address detected: ${email}` };
    }
    return { rule, reason: `External email detected: ${email} (only @${allowedDomain} allowed)` };
  }
  return null;
}

function handleNoDelete(rule: string, _ruleValue: string, ctx: ActionContext): ActionViolation | null {
  const allText = ctx.action + " " + (ctx.tool_name ?? "") + " " + JSON.stringify(ctx.parameters ?? {});
  const destructivePatterns = [
    /\bDELETE\s+FROM\b/i,
    /\bDROP\s+(TABLE|DATABASE|INDEX|SCHEMA)\b/i,
    /\bTRUNCATE\b/i,
    /\brm\s+-rf?\b/i,
    /\bremove\s+all\b/i,
    /\bpurge\b/i,
    /\bdestroy\b/i,
    /\bwipe\b/i,
  ];

  for (const pattern of destructivePatterns) {
    const match = pattern.exec(allText);
    if (match) {
      return { rule, reason: `Destructive operation detected: "${match[0]}"` };
    }
  }
  return null;
}

function handleNoExternalUrls(rule: string, _ruleValue: string, ctx: ActionContext): ActionViolation | null {
  const allText = ctx.action + " " + JSON.stringify(ctx.parameters ?? {});
  const urls = allText.match(/https?:\/\/[^\s"']+/g) ?? [];

  // Allow known safe domains
  const safeDomains = _ruleValue ? _ruleValue.split(",").map(d => d.trim().toLowerCase()) : [];

  for (const url of urls) {
    try {
      const hostname = new URL(url).hostname.toLowerCase();
      if (safeDomains.length > 0 && safeDomains.some(d => hostname === d || hostname.endsWith("." + d))) {
        continue;
      }
      return { rule, reason: `External URL detected: ${url}` };
    } catch {
      continue;
    }
  }
  return null;
}

function handleAllowedTables(rule: string, ruleValue: string, ctx: ActionContext): ActionViolation | null {
  const allowed = ruleValue.split(",").map(t => t.trim().toLowerCase());
  if (allowed.length === 0) return null;

  const allText = ctx.action + " " + JSON.stringify(ctx.parameters ?? {});

  // Match SQL table references
  const tableRefs = allText.match(/(?:FROM|INTO|UPDATE|JOIN|TABLE)\s+[`"']?(\w+)[`"']?/gi) ?? [];

  for (const ref of tableRefs) {
    const tableName = ref.replace(/^(FROM|INTO|UPDATE|JOIN|TABLE)\s+[`"']?/i, "").replace(/[`"']$/, "").toLowerCase();
    if (!allowed.includes(tableName)) {
      return { rule, reason: `Table "${tableName}" is not in allowed list: ${allowed.join(", ")}` };
    }
  }
  return null;
}

function handleDenyPattern(rule: string, ruleValue: string, _ctx: ActionContext): ActionViolation | null {
  if (!ruleValue) return null;

  try {
    const regex = new RegExp(ruleValue, "i");
    const allText = _ctx.action + " " + JSON.stringify(_ctx.parameters ?? {});
    const match = regex.exec(allText);
    if (match) {
      return { rule, reason: `Matched deny pattern: "${match[0]}"` };
    }
  } catch {
    // Invalid regex — skip
  }
  return null;
}

// ─── Rule prefix → handler mapping ────────────────────

const RULE_HANDLERS: Record<string, RuleHandler> = {
  max_amount: handleMaxAmount,
  no_external_email: handleNoExternalEmail,
  no_delete: handleNoDelete,
  no_external_urls: handleNoExternalUrls,
  allowed_tables: handleAllowedTables,
  deny: handleDenyPattern,
};

// ─── Main validator ───────────────────────────────────

export function validateAction(ctx: ActionContext): ActionValidationResult {
  const start = performance.now();
  const violations: ActionViolation[] = [];

  for (const rule of ctx.rules) {
    // Split "max_amount:50" into prefix "max_amount" and value "50"
    const colonIdx = rule.indexOf(":");
    const prefix = colonIdx >= 0 ? rule.slice(0, colonIdx) : rule;
    const value = colonIdx >= 0 ? rule.slice(colonIdx + 1) : "";

    const handler = RULE_HANDLERS[prefix];
    if (!handler) continue; // Unknown rule prefix — skip silently

    const violation = handler(rule, value, ctx);
    if (violation) {
      violations.push(violation);
    }
  }

  const latencyMs = Math.round((performance.now() - start) * 100) / 100;

  return {
    allowed: violations.length === 0,
    violations,
    latencyMs,
  };
}
