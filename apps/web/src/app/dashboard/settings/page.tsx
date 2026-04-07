import { prisma } from "@/lib/prisma";
import { ensureUser } from "@/lib/ensure-user";
import { SettingsClient } from "./SettingsClient";

const KEY_LIMITS: Record<string, number> = {
  FREE: 2, STARTER: 5, PRO: 999, SCALE: 999,
};
const PLAN_LIMITS: Record<string, number> = {
  FREE: 1000, STARTER: 10000, PRO: 50000, SCALE: 200000, ENTERPRISE: Infinity,
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const dbUser = await ensureUser();

  const params = await searchParams;

  const user = await prisma.user.findUnique({
    where: { id: dbUser.id },
    include: {
      apiKeys: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
      webhookConfig: true,
    },
  });

  if (!user) throw new Error("User not found after ensureUser");

  const plan = user.plan ?? "FREE";
  const keyLimit = KEY_LIMITS[plan] ?? 2;
  const scansLimit = PLAN_LIMITS[plan] ?? 1000;
  const hasWebhooks = plan !== "FREE";

  const periodStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const scansUsed = await prisma.scan.count({
    where: { userId: user.id, createdAt: { gte: periodStart } },
  });

  return (
    <SettingsClient
      email={user.email}
      displayName={user.displayName ?? ""}
      plan={plan}
      scansUsed={scansUsed}
      scansLimit={scansLimit}
      keyLimit={keyLimit}
      canAddKeys={user.apiKeys.length < keyLimit}
      isProPlus={hasWebhooks}
      apiKeys={user.apiKeys.map((k) => ({
        id: k.id, name: k.name, environment: k.environment,
        keyPreview: k.keyPreview, usageCount: k.usageCount,
        createdAt: k.createdAt.toISOString(),
      }))}
      webhook={user.webhookConfig ? {
        id: user.webhookConfig.id, url: user.webhookConfig.url,
        events: user.webhookConfig.events, isActive: user.webhookConfig.isActive,
        secretPreview: "whsec_••••" + user.webhookConfig.secret.slice(-4),
      } : null}
      notifications={{
        usageAlerts: user.usageAlerts,
        usageThreshold: user.usageThreshold,
        threatAlerts: user.threatAlerts,
        threatAlertFrequency: user.threatAlertFrequency,
        marketingEmails: user.marketingEmails,
      }}
      initialTab={(params.tab as "keys" | "webhooks" | "account") ?? "account"}
    />
  );
}
