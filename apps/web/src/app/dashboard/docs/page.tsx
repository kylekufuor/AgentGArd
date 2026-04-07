import { prisma } from "@/lib/prisma";
import { ensureUser } from "@/lib/ensure-user";
import { DocsClient } from "./DocsClient";

export default async function DocsPage() {
  const dbUser = await ensureUser();

  const user = await prisma.user.findUnique({
    where: { id: dbUser.id },
    include: {
      apiKeys: {
        where: { isActive: true, environment: "LIVE" },
        orderBy: { createdAt: "asc" },
        take: 1,
      },
    },
  });

  if (!user) throw new Error("User not found after ensureUser");

  const firstKey = user.apiKeys[0];
  const keyPreview = firstKey ? `ag_live_••••${firstKey.keyPreview}` : null;
  const plan = user.plan ?? "FREE";

  return <DocsClient keyPreview={keyPreview} plan={plan} />;
}
