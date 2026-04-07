import crypto from "crypto";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

const VALID_EVENTS = ["scan.flagged", "scan.completed", "key.created", "key.revoked"];

function generateWebhookSecret(): string {
  return "whsec_" + crypto.randomBytes(16).toString("hex");
}

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { clerkId },
    include: { webhookConfig: true },
  });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  if (!["PRO", "SCALE"].includes(user.plan)) {
    return Response.json({ error: "Webhooks require Pro or Scale plan" }, { status: 403 });
  }

  const config = user.webhookConfig;
  if (!config) return Response.json({ data: null });

  return Response.json({
    data: {
      id: config.id,
      url: config.url,
      events: config.events,
      isActive: config.isActive,
      secretPreview: "whsec_••••" + config.secret.slice(-4),
    },
  });
}

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  if (!["PRO", "SCALE"].includes(user.plan)) {
    return Response.json({ error: "Webhooks require Pro or Scale plan" }, { status: 403 });
  }

  const body = await req.json();
  const url = body.url?.trim();
  const events = (body.events as string[])?.filter((e) => VALID_EVENTS.includes(e));

  if (!url || !url.startsWith("https://")) {
    return Response.json({ error: "URL must start with https://" }, { status: 400 });
  }
  if (!events || events.length === 0) {
    return Response.json({ error: "At least one event is required" }, { status: 400 });
  }

  const secret = generateWebhookSecret();

  const config = await prisma.webhookConfig.upsert({
    where: { userId: user.id },
    create: { userId: user.id, url, secret, events },
    update: { url, events, isActive: true },
  });

  return Response.json({
    data: {
      id: config.id,
      url: config.url,
      events: config.events,
      secret: config.secret,
    },
  });
}
