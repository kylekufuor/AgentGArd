---
name: project_pricing_revision
description: Revised pricing tiers for AgentGard — updated April 2026, not yet implemented in API/Stripe config
type: project
---

Revised pricing tiers (approved but not yet wired into Stripe or API config):

| Plan | Price | Scans/mo | Overage | Key change |
|---|---|---|---|---|
| Free | $0 | 5,000 | None (hard stop) | Up from 1k — lets devs actually test |
| Starter | $29 | 50,000 | $0.001/scan | Up from $19/20k — better value density |
| Pro | $79 | 250,000 | $0.0005/scan | Up from $49/100k — scales with production |
| Scale | $299 | 1,000,000 | $0.0003/scan | Up from $199/500k — serious production |
| Enterprise | Custom | Unlimited | Custom | Same |

**Why:** Marketing site (apps/marketing) already reflects these numbers. API config (apps/api) and Stripe products still use old numbers. Need to update both when building billing.

**How to apply:**
1. Create `apps/api/src/config/plans.ts` with these exact numbers
2. Update Stripe products to match
3. Update `packages/db/prisma/seed.ts` subscription defaults
4. Update `apps/api/src/routes/scan.ts` quota check (FREE limit = 5000)
5. Update `apps/api/src/routes/usage.ts` overage rates
6. Update CLAUDE.md pricing table
7. Add changelog entry

Annual discount: 20% (2 months free) across all paid plans.
