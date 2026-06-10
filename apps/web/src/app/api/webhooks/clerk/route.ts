import { Webhook } from "svix";
import { headers } from "next/headers";
import type { WebhookEvent } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { createApiKey } from "@/lib/keys";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) {
    return new Response("Missing CLERK_WEBHOOK_SECRET", { status: 500 });
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response("Missing svix headers", { status: 400 });
  }

  const body = await req.text();
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: WebhookEvent;
  try {
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as WebhookEvent;
  } catch {
    return new Response("Invalid webhook signature", { status: 400 });
  }

  if (evt.type === "user.created") {
    const { id: clerkUserId, email_addresses } = evt.data;
    const email = email_addresses[0]?.email_address;

    if (!email) {
      return new Response("No email in webhook data", { status: 400 });
    }

    // Create user in our DB
    await prisma.user.create({
      data: {
        clerkId: clerkUserId,
        email,
        plan: "FREE",
      },
    });

    // Auto-generate first LIVE API key
    await createApiKey({
      clerkId: clerkUserId,
      name: "Default",
      environment: "LIVE",
    });

    // Send welcome email (fire-and-forget — must never fail the webhook,
    // or Clerk will retry and we'd double-provision the user).
    void sendWelcomeEmail({
      to: email,
      name:
        ("first_name" in evt.data && evt.data.first_name) || null,
    }).catch(() => {});
  }

  if (evt.type === "user.deleted") {
    const { id: clerkUserId } = evt.data;
    if (clerkUserId) {
      // Soft-delete: deactivate all API keys
      const user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
      if (user) {
        await prisma.apiKey.updateMany({
          where: { userId: user.id },
          data: { isActive: false },
        });
      }
    }
  }

  return new Response("ok");
}
