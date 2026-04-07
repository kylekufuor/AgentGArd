import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  if (user.plan === "FREE") {
    return Response.json({ error: { code: "UPGRADE_REQUIRED", message: "Pay as you go requires a paid plan" } }, { status: 403 });
  }

  const body = await req.json();
  const payAsYouGo = Boolean(body.payAsYouGo);

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { payAsYouGo },
  });

  return Response.json({ data: { payAsYouGo: updated.payAsYouGo } });
}
