import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function DELETE() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const result = await prisma.apiKey.updateMany({
    where: { userId: user.id, isActive: true },
    data: { isActive: false },
  });

  return Response.json({ data: { revoked: result.count } });
}
