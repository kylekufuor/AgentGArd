import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createApiKey } from "@/lib/keys";

/**
 * Returns the DB user for the current Clerk session.
 * Auto-creates the user row if the Clerk webhook hasn't fired yet.
 * Redirects to /sign-in if there is no Clerk session.
 *
 * Also guarantees the account has at least one active API key. The Clerk
 * user.created webhook is meant to provision that key, but it only fires when
 * CLERK_WEBHOOK_SECRET is configured. Without this fallback a fresh signup
 * reaches the dashboard with an empty key table and nothing to copy, which is
 * the one thing first-run cannot survive.
 */
export async function ensureUser() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  let user = await prisma.user.findUnique({ where: { clerkId } });

  if (!user) {
    const clerkUser = await currentUser();
    user = await prisma.user.create({
      data: {
        clerkId,
        email:
          clerkUser?.emailAddresses?.[0]?.emailAddress ??
          `${clerkId}@placeholder.local`,
        name: clerkUser?.fullName ?? null,
        plan: "FREE",
      },
    });
  }

  await ensureDefaultApiKey(clerkId, user.id);

  return user;
}

async function ensureDefaultApiKey(clerkId: string, userId: string): Promise<void> {
  try {
    const activeKeys = await prisma.apiKey.count({
      where: { userId, isActive: true },
    });
    if (activeKeys > 0) return;

    await createApiKey({ clerkId, name: "default", environment: "LIVE" });
  } catch {
    // Never block the dashboard on key provisioning. The API Keys table still
    // offers Add Key, and the first-run card tells the user to use it.
  }
}
