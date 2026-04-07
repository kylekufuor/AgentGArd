import { Router } from "express";
import { db } from "../lib/db.js";
import { authMiddleware } from "../middleware/auth.js";
import { rateLimitMiddleware } from "../middleware/rateLimit.js";

export const usageRouter = Router();

const OVERAGE_RATES: Record<string, number> = {
  FREE: 0,
  STARTER: 0.002,
  PRO: 0.001,
  SCALE: 0.0005,
  ENTERPRISE: 0,
};

usageRouter.get(
  "/v1/usage",
  authMiddleware,
  rateLimitMiddleware,
  async (req, res) => {
    const user = req.user!;
    const now = new Date();

    const PLAN_LIMITS: Record<string, number> = {
      FREE: 1000, STARTER: 10000, PRO: 50000, SCALE: 200000, ENTERPRISE: Infinity,
    };

    const plan = user.plan ?? "FREE";
    const periodStart = startOfMonth(now);
    const periodEnd = endOfMonth(now);
    const scansLimit = PLAN_LIMITS[plan] ?? 1000;

    const usage = await db.usageRecord.findFirst({
      where: {
        userId: user.id,
        periodStart: { lte: now },
        periodEnd: { gte: now },
      },
    });

    const scansUsed = usage?.scansUsed ?? 0;
    const overageScans = usage?.overageScans ?? 0;
    const overageRate = OVERAGE_RATES[plan] ?? 0;
    const scansRemaining = Math.max(0, scansLimit - scansUsed);
    const percentUsed =
      scansLimit > 0
        ? Math.round((scansUsed / scansLimit) * 10000) / 100
        : 0;

    res.json({
      data: {
        plan,
        period_start: periodStart.toISOString(),
        period_end: periodEnd.toISOString(),
        scans_used: scansUsed,
        scans_limit: scansLimit,
        scans_remaining: scansRemaining,
        percent_used: percentUsed,
        overage_scans: overageScans,
        overage_cost_usd:
          Math.round(overageScans * overageRate * 1000) / 1000,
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
