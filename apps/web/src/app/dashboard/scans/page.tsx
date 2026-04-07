import { prisma } from "@/lib/prisma";
import { ensureUser } from "@/lib/ensure-user";
import { ScansClient } from "./ScansClient";

export default async function ScansPage() {
  const user = await ensureUser();

  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);

  const [scans, total, flaggedCount, safeCount] = await Promise.all([
    prisma.scan.findMany({
      where: { userId: user.id, createdAt: { gte: sevenDaysAgo } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.scan.count({ where: { userId: user.id, createdAt: { gte: sevenDaysAgo } } }),
    prisma.scan.count({ where: { userId: user.id, safe: false, createdAt: { gte: sevenDaysAgo } } }),
    prisma.scan.count({ where: { userId: user.id, safe: true, createdAt: { gte: sevenDaysAgo } } }),
  ]);

  return (
    <ScansClient
      initialScans={scans.map((s) => ({
        id: s.id,
        input: s.input,
        safe: s.safe,
        threats: s.threats,
        confidence: s.confidence,
        flaggedSegment: s.flaggedSegment,
        detectionLayer: s.detectionLayer,
        latencyMs: s.latencyMs,
        createdAt: s.createdAt.toISOString(),
      }))}
      initialTotal={total}
      initialFlaggedCount={flaggedCount}
      initialSafeCount={safeCount}
    />
  );
}
