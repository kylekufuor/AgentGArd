export async function GET() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
  const start = Date.now();

  try {
    const res = await fetch(`${apiUrl}/health`, { signal: AbortSignal.timeout(5000) });
    const latencyMs = Date.now() - start;

    if (!res.ok) {
      return Response.json({ status: "degraded", latencyMs });
    }

    if (latencyMs > 500) {
      return Response.json({ status: "degraded", latencyMs });
    }

    return Response.json({ status: "operational", latencyMs });
  } catch {
    // API server unreachable — show degraded instead of incident
    // (incident should be reserved for confirmed outages)
    return Response.json({ status: "degraded", latencyMs: Date.now() - start });
  }
}
