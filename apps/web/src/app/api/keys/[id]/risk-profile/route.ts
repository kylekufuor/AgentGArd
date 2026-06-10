import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";
import {
  profileAgentRisk,
  FableNotConfiguredError,
  FableApiError,
} from "@agentgard/scanner";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/keys/[id]/risk-profile
 *
 * Body: { description: string }
 * Runs a Fable-powered risk profile for the described agent and returns a
 * recommended posture. The recommended config maps to ApiKeyThreatConfig fields
 * and can be applied via PATCH /api/keys/[id]/threat-config. User-initiated and
 * low-volume — off the Haiku hot path.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "Not authenticated" } },
      { status: 401 },
    );
  }

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) {
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "User not found" } },
      { status: 401 },
    );
  }

  // Scope to a key the caller owns (gives the "apply" target + auth).
  const key = await prisma.apiKey.findFirst({
    where: { id, userId: user.id, isActive: true },
  });
  if (!key) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Key not found" } },
      { status: 404 },
    );
  }

  let description = "";
  try {
    const body = await req.json();
    if (typeof body?.description === "string") description = body.description.trim();
  } catch {
    // fall through to validation below
  }

  if (description.length < 10) {
    return Response.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "Provide an agent description of at least 10 characters",
        },
      },
      { status: 400 },
    );
  }
  if (description.length > 2000) {
    description = description.slice(0, 2000);
  }

  try {
    const profile = await profileAgentRisk(description);
    return Response.json({ data: profile });
  } catch (err) {
    if (err instanceof FableNotConfiguredError) {
      return Response.json(
        {
          error: {
            code: "FABLE_UNAVAILABLE",
            message: "Fable risk profiling is not configured on this deployment",
          },
        },
        { status: 503 },
      );
    }
    if (err instanceof FableApiError) {
      if (err.apiType === "refusal") {
        return Response.json(
          {
            error: {
              code: "FABLE_REFUSED",
              message:
                "Fable declined to profile this description. Try rephrasing it as a neutral description of what the agent does.",
            },
          },
          { status: 422 },
        );
      }
      return Response.json(
        { error: { code: "FABLE_ERROR", message: err.message } },
        { status: 502 },
      );
    }
    const message = err instanceof Error ? err.message : "Risk profiling failed";
    console.error("[risk-profile] unexpected error:", message);
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Risk profiling failed" } },
      { status: 500 },
    );
  }
}
