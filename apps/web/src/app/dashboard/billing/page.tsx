import { prisma } from "@/lib/prisma";
import { ensureUser } from "@/lib/ensure-user";
import { stripe, PLAN_LIMITS } from "@/lib/stripe";
import { BillingClient } from "./BillingClient";

type Invoice = {
  date: string;
  description: string;
  amount: string;
  status: string;
  pdfUrl: string | null;
};

type PaymentMethod = {
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
} | null;

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string; tab?: string }>;
}) {
  const user = await ensureUser();

  const params = await searchParams;

  const plan = user.plan ?? "FREE";
  const scansLimit = PLAN_LIMITS[plan] ?? 1000;
  const periodStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const periodEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);

  const scansUsed = await prisma.scan.count({
    where: { userId: user.id, createdAt: { gte: periodStart } },
  });

  // Fetch invoices + payment method from Stripe
  let invoices: Invoice[] = [];
  let paymentMethod: PaymentMethod = null;
  let nextChargeAmount: number | null = null;

  if (user.stripeCustomerId) {
    try {
      const [stripeInvoices, customer] = await Promise.all([
        stripe.invoices.list({ customer: user.stripeCustomerId, limit: 10 }),
        stripe.customers.retrieve(user.stripeCustomerId, {
          expand: ["invoice_settings.default_payment_method"],
        }),
      ]);

      invoices = stripeInvoices.data.map((inv) => ({
        date: new Date((inv.created ?? 0) * 1000).toLocaleDateString("en-US", {
          month: "short", day: "numeric", year: "numeric",
        }),
        description: inv.lines.data[0]?.description ?? "Subscription",
        amount: `$${((inv.amount_paid ?? 0) / 100).toFixed(2)}`,
        status: inv.status ?? "unknown",
        pdfUrl: inv.invoice_pdf ?? null,
      }));

      if (typeof customer !== "string" && !customer.deleted) {
        const pm = customer.invoice_settings?.default_payment_method;
        if (pm && typeof pm !== "string" && pm.card) {
          paymentMethod = {
            brand: pm.card.brand ?? "unknown",
            last4: pm.card.last4 ?? "????",
            expMonth: pm.card.exp_month ?? 0,
            expYear: pm.card.exp_year ?? 0,
          };
        }

        // Get upcoming invoice for next charge amount
        try {
          const upcoming = await stripe.invoices.retrieveUpcoming({
            customer: user.stripeCustomerId,
          });
          nextChargeAmount = (upcoming.amount_due ?? 0) / 100;
        } catch {
          // No upcoming invoice
        }
      }
    } catch {
      // Stripe customer might not exist yet
    }
  }

  return (
    <BillingClient
      plan={plan}
      scansUsed={scansUsed}
      scansLimit={scansLimit}
      periodEnd={periodEnd.toISOString()}
      hasStripeCustomer={!!user.stripeCustomerId}
      payAsYouGo={user.payAsYouGo}
      invoices={invoices}
      paymentMethod={paymentMethod}
      nextChargeAmount={nextChargeAmount}
      success={params.success === "true"}
      canceled={params.canceled === "true"}
      initialTab={(params.tab as "plan" | "invoices" | "payment") ?? "plan"}
    />
  );
}
