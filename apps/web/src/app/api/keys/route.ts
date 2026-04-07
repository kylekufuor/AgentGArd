import { auth } from "@clerk/nextjs/server";
import { createApiKey } from "@/lib/keys";

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = body.name?.trim();
  const environment = body.environment === "TEST" ? "TEST" : "LIVE";

  if (!name || name.length > 50) {
    return Response.json({ error: "Name is required (max 50 chars)" }, { status: 400 });
  }

  const result = await createApiKey({ clerkId, name, environment });
  return Response.json({ data: { id: result.id, key: result.raw, preview: result.preview } });
}
