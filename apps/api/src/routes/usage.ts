import { Router } from "express";
import { db } from "../lib/db.js";
import { authMiddleware } from "../middleware/auth.js";
import { rateLimitMiddleware } from "../middleware/rateLimit.js";
import { getPlan } from "../config/plans.js";

export const usageRouter = Router();

usageRouter.get(
  "/v1/usage",
  authMiddleware,
  rateLimitMiddleware,
  async (req, res) => {
    const user = req.user!;
    const now = new Date();

    const planConfig = getPlan(user.plan);
    const plan = planConfig.id;
    const periodStart = startOfMonth(now);
    const periodEnd = endOfMonth(now);
    const scansLimit = planConfig.includedScans;

    const usage = await db.usageRecord.findFirst({
      where: {
        userId: user.id,
        periodStart: { lte: now },
        periodEnd: { gte: now },
      },
    });

    const scansUsed = usage?.scansUsed ?? 0;
    const overageScans = usage?.overageScans ?? 0;
    const overageRate = planConfig.overageRateUsd;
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
