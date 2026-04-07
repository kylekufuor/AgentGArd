import { Router } from "express";
import { db } from "../lib/db.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const start = performance.now();

  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    res.status(503).json({
      data: { status: "degraded", latency_ms: Math.round(performance.now() - start) },
    });
    return;
  }

  res.json({
    data: {
      status: "ok",
      latency_ms: Math.round(performance.now() - start),
    },
  });
});
