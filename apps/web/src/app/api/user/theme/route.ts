import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  const body = await req.json();
  if (body.theme !== "light" && body.theme !== "dark") {
    return Response.json({ error: { code: "INVALID_INPUT", message: "Theme must be 'light' or 'dark'" } }, { status: 400 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { theme: body.theme } });
  return Response.json({ data: { theme: body.theme } });
}
