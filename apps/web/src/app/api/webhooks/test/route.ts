import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { clerkId },
    include: { webhookConfig: true },
  });

  if (!user || !user.webhookConfig) {
    return Response.json({ error: { code: "NOT_CONFIGURED", message: "No webhook configured" } }, { status: 400 });
  }

  const payload = JSON.stringify({
    event: "test",
    scan_id: "scn_test_000",
    verdict: "FLAGGED",
    threat_type: "PROMPT_INJECTION",
    confidence: 0.99,
    timestamp: new Date().toISOString(),
  });

  const signature = crypto
    .createHmac("sha256", user.webhookConfig.secret)
    .update(payload)
    .digest("hex");

  const start = Date.now();
  try {
    const res = await fetch(user.webhookConfig.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-AgentGard-Signature": signature,
      },
      body: payload,
      signal: AbortSignal.timeout(10000),
    });

    const latencyMs = Date.now() - start;

    if (res.ok) {
      return Response.json({ data: { success: true, statusCode: res.status, latencyMs } });
    }

    return Response.json({ data: { success: false, statusCode: res.status, latencyMs, error: `HTTP ${res.status}` } });
  } catch (err) {
    const latencyMs = Date.now() - start;
    const message = err instanceof Error ? err.message : "Connection failed";
    return Response.json({ data: { success: false, latencyMs, error: message } });
  }
}
