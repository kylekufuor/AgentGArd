import { Router } from "express";
import { db } from "../lib/db.js";

export const statsRouter = Router();

statsRouter.get("/v1/stats", async (_req, res) => {
  const totalScans = await db.scan.count();
  const threatsBlocked = await db.scan.count({ where: { safe: false } });
  const latencyAgg = await db.scan.aggregate({ _avg: { latencyMs: true } });

  res.json({
    data: {
      total_scans: totalScans,
      threats_blocked: threatsBlocked,
      agents_protected: 0,
      avg_latency_ms: Math.round(latencyAgg._avg.latencyMs ?? 0),
    },
  });
});
