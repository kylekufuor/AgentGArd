import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { decryptKey } from "@/lib/keys";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });

  const key = await prisma.apiKey.findFirst({
    where: { id, userId: user.id, isActive: true },
  });
  if (!key) return Response.json({ error: "Key not found" }, { status: 404 });

  if (!key.encryptedKey) {
    // Legacy key created before encryption was added — can only show preview
    return Response.json({ key: `${key.environment === "LIVE" ? "ag_live_" : "ag_test_"}${"•".repeat(24)}${key.keyPreview}` });
  }

  const decrypted = decryptKey(key.encryptedKey);
  return Response.json({ key: decrypted });
}
