import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { stripe, PRICE_PLAN_MAP } from "@/lib/stripe";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
  if (!WEBHOOK_SECRET) {
    return new Response("Missing STRIPE_WEBHOOK_SECRET", { status: 500 });
  }

  const body = await req.text();
  const headerPayload = await headers();
  const sig = headerPayload.get("stripe-signature");

  if (!sig) {
    return new Response("Missing stripe-signature header", { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, WEBHOOK_SECRET);
  } catch {
    return new Response("Invalid webhook signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const customerId = session.customer as string;
      const subscriptionId = session.subscription as string;

      if (!customerId || !subscriptionId) break;

      // Look up the subscription to get the plan
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      const priceId = subscription.items.data[0]?.price.id;
      const plan = priceId ? (PRICE_PLAN_MAP[priceId] ?? "FREE") : "FREE";

      await prisma.user.updateMany({
        where: { stripeCustomerId: customerId },
        data: {
          plan,
          stripeSubscriptionId: subscriptionId,
        },
      });
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;
      const priceId = subscription.items.data[0]?.price.id;
      const plan = priceId ? (PRICE_PLAN_MAP[priceId] ?? "FREE") : "FREE";
      const status = subscription.status;

      // Only update plan for active/trialing subscriptions
      if (status === "active" || status === "trialing") {
        await prisma.user.updateMany({
          where: { stripeCustomerId: customerId },
          data: { plan },
        });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;

      // Downgrade to FREE
      await prisma.user.updateMany({
        where: { stripeCustomerId: customerId },
        data: {
          plan: "FREE",
          stripeSubscriptionId: null,
        },
      });
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object;
      const customerId = invoice.customer as string;

      // Could send a warning email here via Resend
      // For now, just log it — the subscription.updated event
      // will handle the actual downgrade if Stripe cancels
      console.warn(`Payment failed for customer ${customerId}`);
      break;
    }
  }

  return new Response("ok");
}
