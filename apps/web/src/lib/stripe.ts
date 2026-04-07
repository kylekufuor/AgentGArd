import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const PLAN_PRICE_MAP: Record<string, string> = {
  STARTER: process.env.STRIPE_PRICE_STARTER!,
  PRO: process.env.STRIPE_PRICE_PRO!,
  SCALE: process.env.STRIPE_PRICE_SCALE!,
};

export const PRICE_PLAN_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(PLAN_PRICE_MAP).map(([plan, priceId]) => [priceId, plan])
);

export const PLAN_LIMITS: Record<string, number> = {
  FREE: 1000,
  STARTER: 10000,
  PRO: 50000,
  SCALE: 200000,
  ENTERPRISE: Infinity,
};
