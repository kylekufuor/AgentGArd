import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  if (!user.stripeCustomerId) {
    return Response.json({ error: "No billing account. Upgrade to a paid plan first." }, { status: 400 });
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${req.headers.get("origin")}/dashboard/billing`,
  });

  return Response.json({ url: session.url });
}
