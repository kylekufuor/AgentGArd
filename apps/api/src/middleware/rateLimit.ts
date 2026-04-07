import type { Request, Response, NextFunction } from "express";
import { sendError, ERRORS } from "../lib/errors.js";

const PLAN_LIMITS: Record<string, number> = {
  FREE: 10,
  STARTER: 60,
  PRO: 300,
  SCALE: 1000,
};

let rateLimiter: {
  limit: (key: string) => Promise<{
    success: boolean;
    limit: number;
    remaining: number;
    reset: number;
  }>;
} | null = null;

let initAttempted = false;

async function getRateLimiter(): Promise<typeof rateLimiter> {
  if (initAttempted) return rateLimiter;
  initAttempted = true;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    console.warn(
      "[AgentGard] UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN not set — rate limiting disabled",
    );
    return null;
  }

  const { Redis } = await import("@upstash/redis");
  const { Ratelimit } = await import("@upstash/ratelimit");

  const redis = new Redis({ url, token });

  rateLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    prefix: "agentgard:ratelimit",
  });

  return rateLimiter;
}

export async function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const limiter = await getRateLimiter();
  if (!limiter) {
    next();
    return;
  }

  const apiKeyId = req.apiKey?.id;
  if (!apiKeyId) {
    next();
    return;
  }

  const plan = req.user?.plan ?? "FREE";
  const planLimit = PLAN_LIMITS[plan] ?? PLAN_LIMITS.FREE;

  const result = await limiter.limit(`${apiKeyId}:${planLimit}`);

  // Scale remaining/limit to the plan's actual limit
  const scaledLimit = planLimit;
  const scaledRemaining = Math.max(
    0,
    Math.round((result.remaining / 60) * planLimit),
  );

  res.setHeader("X-RateLimit-Limit", scaledLimit.toString());
  res.setHeader("X-RateLimit-Remaining", scaledRemaining.toString());
  res.setHeader(
    "X-RateLimit-Reset",
    Math.floor(result.reset / 1000).toString(),
  );

  if (!result.success) {
    sendError(res, ERRORS.RATE_LIMITED());
    return;
  }

  next();
}
