import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (typeof body.usageAlerts === "boolean") data.usageAlerts = body.usageAlerts;
  if (typeof body.usageThreshold === "number" && body.usageThreshold >= 1 && body.usageThreshold <= 100) data.usageThreshold = body.usageThreshold;
  if (typeof body.threatAlerts === "boolean") data.threatAlerts = body.threatAlerts;
  if (typeof body.threatAlertFrequency === "string" && ["immediate", "daily", "weekly"].includes(body.threatAlertFrequency)) data.threatAlertFrequency = body.threatAlertFrequency;
  if (typeof body.marketingEmails === "boolean") data.marketingEmails = body.marketingEmails;

  if (Object.keys(data).length === 0) {
    return Response.json({ error: { code: "INVALID_INPUT", message: "No valid fields to update" } }, { status: 400 });
  }

  const updated = await prisma.user.update({ where: { id: user.id }, data });

  return Response.json({
    data: {
      usageAlerts: updated.usageAlerts,
      usageThreshold: updated.usageThreshold,
      threatAlerts: updated.threatAlerts,
      threatAlertFrequency: updated.threatAlertFrequency,
      marketingEmails: updated.marketingEmails,
    },
  });
}
