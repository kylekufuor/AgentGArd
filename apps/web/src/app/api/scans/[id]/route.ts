import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const scan = await prisma.scan.findUnique({ where: { id } });
  if (!scan) return Response.json({ error: { code: "NOT_FOUND", message: "Scan not found" } }, { status: 404 });

  return Response.json({
    data: {
      id: scan.id,
      input: scan.input,
      safe: scan.safe,
      threats: scan.threats,
      confidence: scan.confidence,
      flaggedSegment: scan.flaggedSegment,
      detectionLayer: scan.detectionLayer,
      latencyMs: scan.latencyMs,
      createdAt: scan.createdAt.toISOString(),
      agentContext: scan.agentContext,
    },
  });
}
