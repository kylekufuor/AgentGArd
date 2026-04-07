import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

/**
 * Returns the DB user for the current Clerk session.
 * Auto-creates the user row if the Clerk webhook hasn't fired yet.
 * Redirects to /sign-in if there is no Clerk session.
 */
export async function ensureUser() {
  const { userId: clerkId } = await auth();
  if (!clerkId) redirect("/sign-in");

  const existing = await prisma.user.findUnique({ where: { clerkId } });
  if (existing) return existing;

  const clerkUser = await currentUser();
  const email =
    clerkUser?.emailAddresses?.[0]?.emailAddress ??
    `${clerkId}@placeholder.local`;

  return prisma.user.create({
    data: {
      clerkId,
      email,
      name: clerkUser?.fullName ?? null,
      plan: "FREE",
    },
  });
}
