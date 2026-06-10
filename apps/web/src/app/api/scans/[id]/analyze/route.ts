import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";
import {
  analyzeThreat,
  FableNotConfiguredError,
  FableApiError,
} from "@agentgard/scanner";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/scans/[id]/analyze
 *
 * Runs a Fable-powered deep-dive on a flagged scan the caller owns. Operates on
 * the flagged segment + threat metadata (raw input is not stored in prod), so
 * it is privacy-preserving by construction. User-initiated and low-volume —
 * deliberately off the Haiku hot path.
 */
export async function POST(
  _req: NextRequest,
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

  const scan = await prisma.scan.findUnique({ where: { id } });
  if (!scan || scan.userId !== user.id) {
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Scan not found" } },
      { status: 404 },
    );
  }

  if (scan.safe) {
    return Response.json(
      {
        error: {
          code: "NOT_FLAGGED",
          message: "Deep-dive analysis is only available for flagged scans",
        },
      },
      { status: 400 },
    );
  }

  try {
    const analysis = await analyzeThreat({
      flaggedSegment: scan.flaggedSegment,
      threats: scan.threats,
      confidence: scan.confidence,
      detectionLayer: scan.detectionLayer,
      agentContext: scan.agentContext,
      rawInput: scan.input || null,
    });
    return Response.json({ data: analysis });
  } catch (err) {
    if (err instanceof FableNotConfiguredError) {
      return Response.json(
        {
          error: {
            code: "FABLE_UNAVAILABLE",
            message: "Fable analysis is not configured on this deployment",
          },
        },
        { status: 503 },
      );
    }
    if (err instanceof FableApiError) {
      // Fable's safety guardrail can decline certain samples (notably heavily
      // obfuscated payloads). Surface that as a clear, non-alarming state
      // distinct from a real upstream error.
      if (err.apiType === "refusal") {
        return Response.json(
          {
            error: {
              code: "FABLE_REFUSED",
              message:
                "Fable declined to analyze this sample. Its safety filter can refuse on obfuscated payloads; plain-text attacks analyze reliably.",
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
    const message =
      err instanceof Error ? err.message : "Deep-dive analysis failed";
    console.error("[analyze] unexpected error:", message);
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Analysis failed" } },
      { status: 500 },
    );
  }
}
