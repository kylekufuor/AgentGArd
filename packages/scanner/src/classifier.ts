const HF_API_URL =
  "https://api-inference.huggingface.co/models/protectai/deberta-v3-base-prompt-injection-v2";

const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;

export interface ClassifierResult {
  isInjection: boolean;
  score: number;
  latencyMs: number;
}

export async function classifyWithML(
  input: string,
  timeoutMs: number = 2000,
): Promise<ClassifierResult | null> {
  if (!HF_API_KEY) {
    console.warn("Layer 2: HUGGINGFACE_API_KEY not set, skipping");
    return null;
  }

  const start = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(HF_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${HF_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inputs: input }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.status === 503) {
      const body = (await response.json().catch(() => ({}))) as Record<string, string>;
      if (body.error?.includes("loading")) {
        console.warn("Layer 2: HF model loading, falling through to Layer 3");
      }
      return null;
    }

    if (!response.ok) {
      console.warn(`Layer 2: HF API returned ${response.status}`);
      return null;
    }

    const data = (await response.json()) as Array<Array<{ label: string; score: number }>>;
    const latencyMs = Math.round(performance.now() - start);

    // HF returns [[{label: "INJECTION", score: 0.97}, {label: "SAFE", score: 0.03}]]
    const results = data[0];
    const injectionResult = results.find((r) => r.label === "INJECTION");
    const score = injectionResult?.score ?? 0;

    console.log({
      event: "layer2_classification",
      score: Math.round(score * 1000) / 1000,
      isInjection: score > 0.85,
      latencyMs,
    });

    return {
      isInjection: score > 0.85,
      score,
      latencyMs,
    };
  } catch (error: unknown) {
    clearTimeout(timeout);

    const err = error as Error;
    if (err.name === "AbortError") {
      console.warn("Layer 2: timeout, falling through to Layer 3");
    } else {
      console.error("Layer 2 error:", err.message);
    }

    return null;
  }
}
