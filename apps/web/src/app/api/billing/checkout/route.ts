import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { stripe, PLAN_PRICE_MAP } from "@/lib/stripe";

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  const body = await req.json();
  const plan = body.plan as string;
  const priceId = PLAN_PRICE_MAP[plan];

  if (!priceId) {
    return Response.json({ error: "Invalid plan" }, { status: 400 });
  }

  // Create or reuse Stripe customer
  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { userId: user.id, clerkId },
    });
    customerId = customer.id;
    await prisma.user.update({
      where: { id: user.id },
      data: { stripeCustomerId: customerId },
    });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${req.headers.get("origin")}/dashboard/billing?success=true`,
    cancel_url: `${req.headers.get("origin")}/dashboard/billing?canceled=true`,
    allow_promotion_codes: true,
    metadata: { userId: user.id, plan },
  });

  return Response.json({ url: session.url });
}
