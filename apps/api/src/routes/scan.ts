import { Router } from "express";
import { z } from "zod";
import { scan } from "@agentgard/scanner";
import { db } from "../lib/db.js";
import { sha256 } from "../lib/hash.js";
import { sendError, ERRORS } from "../lib/errors.js";
import { generateBlockResponse } from "../lib/blockResponse.js";
import { sendQuotaWarningEmail } from "../lib/email.js";
import { authMiddleware } from "../middleware/auth.js";
import { rateLimitMiddleware } from "../middleware/rateLimit.js";

export const scanRouter = Router();

const THREAT_TYPES = [
  "PROMPT_INJECTION",
  "JAILBREAK",
  "PII_EXPOSURE",
  "SYSTEM_OVERRIDE",
  "DATA_EXFILTRATION",
  "HARMFUL_CONTENT",
  "OFF_TOPIC_ABUSE",
  "TOOL_POISONING",
  "TOOL_OUTPUT_INJECTION",
  "SQL_INJECTION",
  "INVISIBLE_TEXT",
] as const;

const SURFACES = ["input", "tool_definition", "tool_output"] as const;

const PLAN_LIMITS: Record<string, number> = {
  FREE: 1000,
  STARTER: 10000,
  PRO: 50000,
  SCALE: 200000,
  ENTERPRISE: Infinity,
};

const scanBodySchema = z.object({
  input: z
    .string()
    .min(1, "input is required")
    .max(32000, "input must be at most 32000 characters"),
  agent_context: z.string().optional(),
  surface: z.enum(SURFACES).optional(),
  options: z
    .object({
      threat_types: z.array(z.enum(THREAT_TYPES)).optional(),
      confidence_threshold: z.number().min(0).max(1).optional(),
      return_explanation: z.boolean().optional(),
      block_mode: z.enum(["branded", "custom", "silent"]).optional(),
    })
    .optional(),
});

scanRouter.post(
  "/v1/scan",
  authMiddleware,
  rateLimitMiddleware,
  async (req, res) => {
    const parsed = scanBodySchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join(", ");
      sendError(res, ERRORS.VALIDATION_ERROR(msg));
      return;
    }

    const { input, agent_context, surface, options } = parsed.data;
    const user = req.user!;
    const apiKey = req.apiKey!;

    // Check quota
    const plan = user.plan ?? "FREE";
    const now = new Date();
    const periodStart = startOfMonth(now);
    const periodEnd = endOfMonth(now);
    const scansLimit = PLAN_LIMITS[plan] ?? PLAN_LIMITS.FREE;

    const usage = await db.usageRecord.findFirst({
      where: {
        userId: user.id,
        periodStart: { lte: now },
        periodEnd: { gte: now },
      },
    });

    const scansUsed = usage?.scansUsed ?? 0;

    if (plan === "FREE" && scansUsed >= scansLimit) {
      sendError(res, ERRORS.QUOTA_EXCEEDED());
      return;
    }

    // Fetch per-key threat config
    const threatConfig = await db.apiKeyThreatConfig.findUnique({
      where: { apiKeyId: apiKey.id },
    });

    // Map config to enabled threat types (default all true)
    const configMap: Record<string, boolean> = {
      PROMPT_INJECTION: true, // always on
      JAILBREAK: threatConfig?.jailbreak ?? true,
      PII_EXPOSURE: threatConfig?.piiExfiltration ?? true,
      SYSTEM_OVERRIDE: threatConfig?.roleOverride ?? true,
      DATA_EXFILTRATION: threatConfig?.systemPromptLeak ?? true,
      HARMFUL_CONTENT: true,
      OFF_TOPIC_ABUSE: threatConfig?.taskHijack ?? true,
      // Tool / skill / MCP surface threats — always on (no per-key toggle yet)
      TOOL_POISONING: true,
      TOOL_OUTPUT_INJECTION: true,
      SQL_INJECTION: true,
      INVISIBLE_TEXT: true,
    };

    const enabledThreats = THREAT_TYPES.filter((t) => configMap[t]);
    const skippedThreats = THREAT_TYPES.filter((t) => !configMap[t]);

    // Merge with request-level threat_types filter (intersection)
    const requestedTypes = options?.threat_types;
    const finalThreats = requestedTypes
      ? enabledThreats.filter((t) => requestedTypes.includes(t))
      : enabledThreats;

    // Policy gate for the Fable escalation tier: deployment opt-in via env, and
    // never on the cost-sensitive FREE plan. When on, ambiguous verdicts are
    // auto-escalated to Fable inside the scanner (gray band + graceful
    // fallback handled there).
    const escalateOnAmbiguous =
      process.env.FABLE_ESCALATION_ENABLED === "true" && plan !== "FREE";

    // Run scan
    const result = await scan({
      input,
      agentContext: agent_context,
      surface: surface ?? "input",
      options: {
        threatTypes: finalThreats as typeof THREAT_TYPES[number][],
        confidenceThreshold: options?.confidence_threshold,
        returnExplanation: options?.return_explanation,
        escalateOnAmbiguous,
      },
    });

    const inputHash = sha256(input);
    const isDev = process.env.NODE_ENV === "development";

    // Write scan record
    const scanRecord = await db.scan.create({
      data: {
        userId: user.id,
        apiKeyId: apiKey.id,
        input: isDev ? input : "",
        inputHash,
        agentContext: agent_context ?? null,
        safe: result.safe,
        threats: result.threats,
        confidence: result.confidence,
        flaggedSegment: result.flaggedSegment,
        detectionLayer: result.detectionLayer,
        latencyMs: result.latencyMs,
        llmModel: result.llmModel,
        llmTokensUsed: result.llmTokensUsed,
        mlScore: result.mlScore,
      },
    });

    // Upsert usage record
    if (usage) {
      await db.usageRecord.update({
        where: { id: usage.id },
        data: {
          scansUsed: { increment: 1 },
          overageScans:
            scansUsed + 1 > scansLimit ? { increment: 1 } : undefined,
        },
      });
    } else {
      await db.usageRecord.create({
        data: {
          userId: user.id,
          periodStart,
          periodEnd,
          scansUsed: 1,
          scansLimit,
          overageScans: 0,
        },
      });
    }

    // Fire a one-time usage warning the moment usage crosses the user's
    // configured threshold. Each scan increments scansUsed by exactly 1, so the
    // crossing condition is true for precisely one scan per period — idempotent
    // with no extra state. Fire-and-forget: never blocks or breaks the response.
    const newScansUsed = scansUsed + 1;
    const thresholdPercent = user.usageThreshold ?? 80;
    if (user.usageAlerts !== false && Number.isFinite(scansLimit) && scansLimit > 0) {
      const thresholdCount = Math.ceil((scansLimit * thresholdPercent) / 100);
      if (scansUsed < thresholdCount && newScansUsed >= thresholdCount) {
        void sendQuotaWarningEmail({
          to: user.email,
          name: user.displayName ?? user.name,
          plan,
          scansUsed: newScansUsed,
          scansLimit,
          thresholdPercent,
        }).catch(() => {});
      }
    }

    // Generate block response if flagged
    const blockMode = options?.block_mode ?? "branded";
    const blockResponse = !result.safe
      ? generateBlockResponse({
          mode: blockMode,
          threats: result.threats,
          flaggedSegment: result.flaggedSegment,
        })
      : null;

    res.json({
      data: {
        scan_id: scanRecord.id,
        safe: result.safe,
        threats: result.threats,
        confidence: result.confidence,
        flagged_segment: result.flaggedSegment,
        explanation: result.explanation,
        detection_layer: result.detectionLayer,
        ml_score: result.mlScore,
        latency_ms: result.latencyMs,
        timestamp: scanRecord.createdAt.toISOString(),
        threats_checked: [...finalThreats],
        threats_skipped: [...skippedThreats],
        ...(blockResponse ?? {}),
      },
    });
  },
);

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}
