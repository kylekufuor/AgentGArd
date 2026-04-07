import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const displayName = body.displayName?.trim();

  if (typeof displayName !== "string" || displayName.length > 100) {
    return Response.json({ error: "Invalid display name" }, { status: 400 });
  }

  await prisma.user.update({
    where: { clerkId },
    data: { displayName: displayName || null },
  });

  return Response.json({ data: { displayName } });
}

export async function DELETE() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  // Revoke all API keys
  await prisma.apiKey.updateMany({
    where: { userId: user.id },
    data: { isActive: false },
  });

  // Delete user from DB (cascades to scans, keys, etc.)
  await prisma.user.delete({ where: { id: user.id } });

  // Delete from Clerk
  const clerk = await clerkClient();
  await clerk.users.deleteUser(clerkId);

  return Response.json({ data: { deleted: true } });
}
