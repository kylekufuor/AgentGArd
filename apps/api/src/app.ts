import express from "express";
import cors from "cors";
import { healthRouter } from "./routes/health.js";
import { scanRouter } from "./routes/scan.js";
import { scansRouter } from "./routes/scans.js";
import { usageRouter } from "./routes/usage.js";
import { keysRouter } from "./routes/keys.js";
import { statsRouter } from "./routes/stats.js";
import "./lib/types.js";

export const app = express();

app.use(cors());
app.use(express.json());

// Root
app.get("/", (_req, res) => {
  res.json({
    name: "AgentGard API",
    version: "1.0.0",
    docs: "https://docs.agentgard.dev",
    health: "/health",
  });
});

// Routes
app.use(healthRouter);
app.use(scanRouter);
app.use(scansRouter);
app.use(usageRouter);
app.use(keysRouter);
app.use(statsRouter);

// Global error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error("[AgentGard] Unhandled error:", err.message);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "An internal error occurred",
      },
    });
  },
);
