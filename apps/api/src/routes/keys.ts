import { Router } from "express";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "../lib/db.js";
import { sha256 } from "../lib/hash.js";
import { sendError, ERRORS } from "../lib/errors.js";
type KeyEnv = "LIVE" | "TEST";

export const keysRouter = Router();

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
  environment: z.enum(["LIVE", "TEST"]),
});

// Stub session check — to be replaced with Better-Auth in Day 2.
// For now, expects Authorization: Bearer session:<userId>
async function sessionAuth(
  req: import("express").Request,
  res: import("express").Response,
  next: import("express").NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer session:")) {
    sendError(res, ERRORS.UNAUTHORIZED("Session authentication required"));
    return;
  }

  const userId = header.slice("Bearer session:".length);
  const user = await db.user.findUnique({ where: { id: userId } });

  if (!user) {
    sendError(res, ERRORS.UNAUTHORIZED("Invalid session"));
    return;
  }

  req.user = user;
  next();
}

keysRouter.post("/v1/keys", sessionAuth, async (req, res) => {
  const parsed = createKeySchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.errors.map((e) => e.message).join(", ");
    sendError(res, ERRORS.VALIDATION_ERROR(msg));
    return;
  }

  const { name, environment } = parsed.data;
  const user = req.user!;

  const prefix = environment === "LIVE" ? "ag_live_" : "ag_test_";
  const rawKey = prefix + randomBytes(16).toString("hex");
  const keyHash = sha256(rawKey);
  const keyPreview = rawKey.slice(-4);

  const apiKey = await db.apiKey.create({
    data: {
      userId: user.id,
      name,
      key: keyHash,
      keyPreview,
      environment: environment as KeyEnv,
    },
  });

  // Return the full key ONCE — it is never stored in plaintext
  res.status(201).json({
    data: {
      id: apiKey.id,
      name: apiKey.name,
      key: rawKey,
      key_preview: `...${keyPreview}`,
      environment: apiKey.environment,
      created_at: apiKey.createdAt.toISOString(),
    },
  });
});

keysRouter.delete("/v1/keys/:id", sessionAuth, async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const apiKey = await db.apiKey.findUnique({
    where: { id },
  });

  if (!apiKey || apiKey.userId !== req.user!.id) {
    sendError(res, ERRORS.INVALID_INPUT("API key not found"));
    return;
  }

  await db.apiKey.update({
    where: { id: apiKey.id },
    data: { isActive: false },
  });

  res.json({
    data: { id: apiKey.id, revoked: true },
  });
});
