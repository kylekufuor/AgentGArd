/**
 * Single source of truth for AgentGard plan limits.
 *
 * Every number here is what the API actually enforces. Nothing may hardcode a
 * plan limit outside this file: routes import from here, and
 * `scripts/check-docs.sh` reads `PLANS.FREE.includedScans` out of this file and
 * compares it against the number published on the public pricing page.
 *
 * If you change a limit here you must also update:
 *   - apps/marketing/src/app/pricing/page.tsx
 *   - apps/marketing/src/components/ScanEstimator.tsx
 *   - apps/marketing/src/app/changelog/page.tsx
 */

export const PLAN_IDS = [
  "FREE",
  "STARTER",
  "PRO",
  "SCALE",
  "ENTERPRISE",
] as const;

export type PlanId = (typeof PLAN_IDS)[number];

export interface PlanConfig {
  /** Stable machine identifier, matches the Plan column on User. */
  readonly id: PlanId;
  /** Display name used in dashboards and emails. */
  readonly label: string;
  /** Recurring subscription price in USD per month. */
  readonly monthlyPriceUsd: number;
  /** Scans included in the monthly price. `Infinity` means uncapped. */
  readonly includedScans: number;
  /** USD charged per scan once `includedScans` is exhausted. */
  readonly overageRateUsd: number;
  /**
   * When true, requests are rejected with QUOTA_EXCEEDED at the limit instead
   * of metering overage. Only FREE cuts off; paid plans meter and bill.
   */
  readonly hardCutoffAtLimit: boolean;
}

export const PLANS: Readonly<Record<PlanId, PlanConfig>> = {
  FREE: {
    id: "FREE",
    label: "Free",
    monthlyPriceUsd: 0,
    includedScans: 1000,
    overageRateUsd: 0,
    hardCutoffAtLimit: true,
  },
  STARTER: {
    id: "STARTER",
    label: "Starter",
    monthlyPriceUsd: 10,
    includedScans: 10000,
    overageRateUsd: 0.002,
    hardCutoffAtLimit: false,
  },
  PRO: {
    id: "PRO",
    label: "Pro",
    monthlyPriceUsd: 29,
    includedScans: 50000,
    overageRateUsd: 0.001,
    hardCutoffAtLimit: false,
  },
  SCALE: {
    id: "SCALE",
    label: "Scale",
    monthlyPriceUsd: 89,
    includedScans: 200000,
    overageRateUsd: 0.0005,
    hardCutoffAtLimit: false,
  },
  ENTERPRISE: {
    id: "ENTERPRISE",
    label: "Enterprise",
    monthlyPriceUsd: 0,
    includedScans: Infinity,
    overageRateUsd: 0,
    hardCutoffAtLimit: false,
  },
};

export const DEFAULT_PLAN: PlanConfig = PLANS.FREE;

export function isPlanId(value: string | null | undefined): value is PlanId {
  return (
    typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value)
  );
}

/**
 * Resolve an arbitrary stored plan string to its config. Unknown or missing
 * plans resolve to FREE, which is the safe direction: least quota, hard cutoff.
 */
export function getPlan(value: string | null | undefined): PlanConfig {
  return isPlanId(value) ? PLANS[value] : DEFAULT_PLAN;
}
