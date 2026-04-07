import type { Request, Response, NextFunction } from "express";
import { db } from "../lib/db.js";
import { sha256 } from "../lib/hash.js";
import { sendError, ERRORS } from "../lib/errors.js";

const KEY_PATTERN = /^ag_(live|test)_[0-9a-f]{32}$/;

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header) {
    sendError(res, ERRORS.UNAUTHORIZED("Missing Authorization header"));
    return;
  }

  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    sendError(res, ERRORS.UNAUTHORIZED("Authorization header must be: Bearer <api_key>"));
    return;
  }

  const rawKey = parts[1];
  if (!KEY_PATTERN.test(rawKey)) {
    sendError(res, ERRORS.UNAUTHORIZED("Invalid API key format"));
    return;
  }

  const keyHash = sha256(rawKey);

  const apiKey = await db.apiKey.findUnique({
    where: { key: keyHash },
    include: { user: true },
  });

  if (!apiKey) {
    sendError(res, ERRORS.UNAUTHORIZED("API key not found"));
    return;
  }

  if (!apiKey.isActive) {
    sendError(res, ERRORS.UNAUTHORIZED("API key has been revoked"));
    return;
  }

  // Update lastUsedAt (fire-and-forget)
  db.apiKey
    .update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
    .catch(() => {});

  req.user = apiKey.user;
  req.apiKey = apiKey;

  next();
}
