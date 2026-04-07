import { prisma } from "@/lib/prisma";
import { ensureUser } from "@/lib/ensure-user";
import { DashboardClient } from "./DashboardClient";

const PLAN_LIMITS: Record<string, number> = {
  FREE: 1000,
  STARTER: 10000,
  PRO: 50000,
  SCALE: 200000,
  ENTERPRISE: Infinity,
};

export default async function DashboardPage() {
  const dbUser = await ensureUser();

  const user = (await prisma.user.findUnique({
    where: { id: dbUser.id },
    include: {
      apiKeys: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
    },
  }))!;

  const plan = user.plan ?? "FREE";
  const periodStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const scansLimit = PLAN_LIMITS[plan] ?? 1000;

  const scansUsed = await prisma.scan.count({
    where: { userId: user.id, createdAt: { gte: periodStart } },
  });

  const threatsBlocked = await prisma.scan.count({
    where: { userId: user.id, safe: false, createdAt: { gte: periodStart } },
  });

  const latencyAgg = await prisma.scan.aggregate({
    where: { userId: user.id, createdAt: { gte: periodStart } },
    _avg: { latencyMs: true },
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayCount = await prisma.scan.count({
    where: { userId: user.id, createdAt: { gte: todayStart } },
  });

  const recentScans = await prisma.scan.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      input: true,
      safe: true,
      threats: true,
      latencyMs: true,
      createdAt: true,
      confidence: true,
      flaggedSegment: true,
      detectionLayer: true,
    },
  });

  // First LIVE key preview for MCP section
  const firstKey = user.apiKeys.find((k) => k.environment === "LIVE");
  const keyPreview = firstKey ? `ag_live_••••${firstKey.keyPreview}` : null;

  return (
    <DashboardClient
      plan={plan}
      scansUsed={scansUsed}
      scansLimit={scansLimit}
      threatsBlocked={threatsBlocked}
      avgLatencyMs={Math.round(latencyAgg._avg.latencyMs ?? 0)}
      todayCount={todayCount}
      hasStripeCustomer={!!user.stripeCustomerId}
      keyPreview={keyPreview}
      recentScans={recentScans.map((s) => ({
        id: s.id,
        input: s.input,
        safe: s.safe,
        threats: s.threats,
        latencyMs: s.latencyMs,
        createdAt: s.createdAt.toISOString(),
        confidence: s.confidence,
        flaggedSegment: s.flaggedSegment,
        detectionLayer: s.detectionLayer,
      }))}
      apiKeys={user.apiKeys.map((k) => ({
        id: k.id,
        name: k.name,
        environment: k.environment,
        keyPreview: k.keyPreview,
        usageCount: k.usageCount,
        createdAt: k.createdAt.toISOString(),
      }))}
    />
  );
}
