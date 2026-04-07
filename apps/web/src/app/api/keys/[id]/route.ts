import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { revokeApiKey } from "@/lib/keys";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const key = await prisma.apiKey.findFirst({ where: { id, userId: user.id } });
  if (!key) return Response.json({ error: "Key not found" }, { status: 404 });

  const updated = await prisma.apiKey.update({
    where: { id },
    data: { name: String(body.name).slice(0, 64) },
  });

  return Response.json({ data: { id: updated.id, name: updated.name } });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    await revokeApiKey(id, clerkId);
    return Response.json({ data: { success: true } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Key not found";
    const status = msg === "Cannot delete your only API key" ? 409 : 404;
    return Response.json({ error: msg }, { status });
  }
}
