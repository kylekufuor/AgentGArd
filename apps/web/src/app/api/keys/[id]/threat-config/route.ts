import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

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
    include: { threatConfig: true },
  });
  if (!key) return Response.json({ error: "Key not found" }, { status: 404 });

  // Lazy create if missing
  const config = key.threatConfig ?? await prisma.apiKeyThreatConfig.create({
    data: { apiKeyId: key.id },
  });

  return Response.json({ data: config });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "Not found" }, { status: 404 });

  // promptInjection cannot be disabled
  if (body.promptInjection === false) {
    return Response.json({ error: "PROMPT_INJECTION cannot be disabled" }, { status: 400 });
  }

  // Whitelist allowed fields
  const allowed = ["jailbreak", "piiExfiltration", "roleOverride", "systemPromptLeak", "obfuscatedInjection", "taskHijack"];
  const updates: Record<string, boolean> = {};
  for (const field of allowed) {
    if (typeof body[field] === "boolean") {
      updates[field] = body[field];
    }
  }

  // Verify key belongs to user
  const key = await prisma.apiKey.findFirst({
    where: { id, userId: user.id, isActive: true },
  });
  if (!key) return Response.json({ error: "Key not found" }, { status: 404 });

  const config = await prisma.apiKeyThreatConfig.upsert({
    where: { apiKeyId: id },
    update: updates,
    create: { apiKeyId: id, ...updates },
  });

  return Response.json({ data: config });
}
