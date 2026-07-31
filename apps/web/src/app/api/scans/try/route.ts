import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { decryptKey } from "@/lib/keys";
import {
  ONBOARDING_SAMPLE_IDS,
  getOnboardingSample,
} from "@/lib/onboarding-samples";

/**
 * POST /api/scans/try
 *
 * Runs one known-malicious sample from the onboarding catalog against the
 * caller's own API key and returns the verdict. Session-authenticated: there is
 * no public surface here, and the API key never reaches the browser.
 *
 * This is a thin proxy to the real POST /v1/scan, on purpose. The scan is
 * metered, recorded, and shows up in scan history exactly like a scan the
 * developer makes from their own code, so the first-run demo is the product
 * rather than a mock of it.
 */

const bodySchema = z.object({
  sampleId: z.enum(ONBOARDING_SAMPLE_IDS),
});

const upstreamSuccessSchema = z.object({
  data: z.object({
    scan_id: z.string(),
    safe: z.boolean(),
    threats: z.array(z.string()),
    confidence: z.number(),
    flagged_segment: z.string().nullable().optional(),
    detection_layer: z.string(),
    latency_ms: z.number(),
  }),
});

const upstreamErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

function fail(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(req: Request): Promise<Response> {
  const { userId: clerkId } = await auth();
  if (!clerkId) return fail("UNAUTHORIZED", "Not authenticated", 401);

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return fail("VALIDATION_ERROR", "Body must be JSON", 422);
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "sampleId must be a known onboarding sample", 422);
  }

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return fail("UNAUTHORIZED", "User not found", 401);

  const apiKey = await prisma.apiKey.findFirst({
    where: { userId: user.id, isActive: true, encryptedKey: { not: null } },
    orderBy: [{ environment: "asc" }, { createdAt: "asc" }],
  });

  if (!apiKey || !apiKey.encryptedKey) {
    return fail(
      "NO_API_KEY",
      "No API key available. Create one from the API Keys table, then try again.",
      409,
    );
  }

  let rawKey: string;
  try {
    rawKey = decryptKey(apiKey.encryptedKey);
  } catch {
    return fail(
      "KEY_UNREADABLE",
      "This key was created before key encryption shipped. Create a new key and try again.",
      409,
    );
  }

  const sample = getOnboardingSample(parsed.data.sampleId);
  // NEXT_PUBLIC_API_URL is the explicit override. Without it, fall back to the
  // hosted API in production rather than localhost, so a missing env var on the
  // dashboard deploy does not silently break the first-run scan.
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL ??
    (process.env.NODE_ENV === "production"
      ? "https://api.agentgard.dev"
      : "http://localhost:3001");

  let upstream: Response;
  try {
    upstream = await fetch(`${apiUrl}/v1/scan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${rawKey}`,
      },
      body: JSON.stringify({
        input: sample.input,
        agent_context: sample.agentContext,
      }),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
  } catch {
    return fail(
      "API_UNREACHABLE",
      `The scan API at ${apiUrl} did not respond. Try again in a moment.`,
      502,
    );
  }

  let payload: unknown;
  try {
    payload = await upstream.json();
  } catch {
    return fail("API_BAD_RESPONSE", "The scan API returned a response we could not read.", 502);
  }

  if (!upstream.ok) {
    const asError = upstreamErrorSchema.safeParse(payload);
    if (asError.success) {
      return Response.json({ error: asError.data.error }, { status: upstream.status });
    }
    return fail("API_BAD_RESPONSE", "The scan API returned an unexpected error.", 502);
  }

  const result = upstreamSuccessSchema.safeParse(payload);
  if (!result.success) {
    return fail("API_BAD_RESPONSE", "The scan API returned an unexpected response shape.", 502);
  }

  const { data } = result.data;

  return Response.json({
    data: {
      scan_id: data.scan_id,
      safe: data.safe,
      threats: data.threats,
      confidence: data.confidence,
      flagged_segment: data.flagged_segment ?? null,
      detection_layer: data.detection_layer,
      latency_ms: data.latency_ms,
      sample: {
        id: sample.id,
        label: sample.label,
        input: sample.input,
      },
    },
  });
}
