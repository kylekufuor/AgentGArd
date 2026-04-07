import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: { code: "UNAUTHORIZED", message: "Not authenticated" } }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: { code: "UNAUTHORIZED", message: "User not found" } }, { status: 401 });

  const params = req.nextUrl.searchParams;
  const verdict = params.get("verdict") ?? "all";
  const range = params.get("range") ?? "7days";
  const search = params.get("search") ?? "";
  const page = Math.max(1, parseInt(params.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(params.get("limit") ?? "25", 10)));
  const format = params.get("format");

  const where: Record<string, unknown> = { userId: user.id };

  if (verdict === "flagged") where.safe = false;
  else if (verdict === "safe") where.safe = true;

  const now = new Date();
  if (range === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    where.createdAt = { gte: start };
  } else if (range === "7days") {
    where.createdAt = { gte: new Date(now.getTime() - 7 * 86400000) };
  } else if (range === "30days") {
    where.createdAt = { gte: new Date(now.getTime() - 30 * 86400000) };
  }

  if (search) {
    where.input = { contains: search, mode: "insensitive" };
  }

  const [scans, total] = await Promise.all([
    prisma.scan.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.scan.count({ where }),
  ]);

  if (format === "csv") {
    const allScans = await prisma.scan.findMany({ where, orderBy: { createdAt: "desc" } });
    const header = "id,createdAt,safe,threats,confidence,detectionLayer,latencyMs,input\n";
    const rows = allScans.map((s) =>
      `${s.id},${s.createdAt.toISOString()},${s.safe},"${s.threats.join(";")}",${s.confidence},${s.detectionLayer},${s.latencyMs},"${s.input.replace(/"/g, '""')}"`
    ).join("\n");
    return new Response(header + rows, {
      headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=agentgard-scans.csv" },
    });
  }

  return Response.json({
    scans: scans.map((s) => ({
      id: s.id,
      input: s.input,
      safe: s.safe,
      threats: s.threats,
      confidence: s.confidence,
      flaggedSegment: s.flaggedSegment,
      detectionLayer: s.detectionLayer,
      latencyMs: s.latencyMs,
      createdAt: s.createdAt.toISOString(),
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  });
}
