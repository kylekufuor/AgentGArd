import { Router } from "express";
import { z } from "zod";
import { db } from "../lib/db.js";
import { sendError, ERRORS } from "../lib/errors.js";
import { authMiddleware } from "../middleware/auth.js";
import { rateLimitMiddleware } from "../middleware/rateLimit.js";

export const scansRouter = Router();

const THREAT_TYPES = [
  "PROMPT_INJECTION",
  "JAILBREAK",
  "PII_EXPOSURE",
  "SYSTEM_OVERRIDE",
  "DATA_EXFILTRATION",
  "HARMFUL_CONTENT",
  "OFF_TOPIC_ABUSE",
] as const;

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  safe: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  threat: z.enum(THREAT_TYPES).optional(),
});

scansRouter.get(
  "/v1/scans",
  authMiddleware,
  rateLimitMiddleware,
  async (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join(", ");
      sendError(res, ERRORS.VALIDATION_ERROR(msg));
      return;
    }

    const { page, limit, safe, threat } = parsed.data;
    const userId = req.user!.id;

    const where = {
      userId,
      ...(safe !== undefined ? { safe } : {}),
      ...(threat ? { threats: { has: threat } } : {}),
    };

    const [scans, total] = await Promise.all([
      db.scan.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          safe: true,
          threats: true,
          confidence: true,
          flaggedSegment: true,
          detectionLayer: true,
          latencyMs: true,
          agentContext: true,
          createdAt: true,
        },
      }),
      db.scan.count({ where }),
    ]);

    res.json({
      data: {
        scans: scans.map((s) => ({
          scan_id: s.id,
          safe: s.safe,
          threats: s.threats,
          confidence: s.confidence,
          flagged_segment: s.flaggedSegment,
          detection_layer: s.detectionLayer,
          latency_ms: s.latencyMs,
          agent_context: s.agentContext,
          timestamp: s.createdAt.toISOString(),
        })),
        pagination: {
          page,
          limit,
          total,
          has_next: page * limit < total,
        },
      },
    });
  },
);

scansRouter.get(
  "/v1/scans/:id",
  authMiddleware,
  rateLimitMiddleware,
  async (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const scanRecord = await db.scan.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        safe: true,
        threats: true,
        confidence: true,
        flaggedSegment: true,
        detectionLayer: true,
        latencyMs: true,
        llmModel: true,
        llmTokensUsed: true,
        agentContext: true,
        createdAt: true,
      },
    });

    if (!scanRecord || scanRecord.userId !== req.user!.id) {
      sendError(res, ERRORS.INVALID_INPUT("Scan not found"));
      return;
    }

    res.json({
      data: {
        scan_id: scanRecord.id,
        safe: scanRecord.safe,
        threats: scanRecord.threats,
        confidence: scanRecord.confidence,
        flagged_segment: scanRecord.flaggedSegment,
        detection_layer: scanRecord.detectionLayer,
        latency_ms: scanRecord.latencyMs,
        llm_model: scanRecord.llmModel,
        llm_tokens_used: scanRecord.llmTokensUsed,
        agent_context: scanRecord.agentContext,
        timestamp: scanRecord.createdAt.toISOString(),
      },
    });
  },
);
