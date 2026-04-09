// Next.js 16 renames middleware.ts → proxy.ts, but proxy does NOT support
// the edge runtime. Clerk's clerkMiddleware requires edge, so we keep
// middleware.ts (deprecated but functional) until Clerk ships a proxy adapter.

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtected = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
