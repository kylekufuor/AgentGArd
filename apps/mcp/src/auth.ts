import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

export { db };

const KEY_PATTERN = /^ag_(live|test)_[0-9a-f]{32}$/;

function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

// The same auth logic as the REST API:
// 1. Extract Bearer token from Authorization header
// 2. Validate format (ag_live_ or ag_test_ + 32 hex chars)
// 3. SHA-256 hash it (we never store raw keys)
// 4. Look up the hash in the database
// 5. Return the user and their plan

export interface AuthResult {
  user: { id: string; plan: string | null };
  apiKey: { id: string };
}

export interface AuthError {
  code: number;
  message: string;
}

export async function authenticate(
  authHeader: string | undefined,
): Promise<AuthResult | AuthError> {
  if (!authHeader) {
    return { code: -32600, message: "Missing Authorization header. Use: Bearer ag_live_..." };
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return { code: -32600, message: "Authorization header must be: Bearer <api_key>" };
  }

  const rawKey = parts[1];
  if (!KEY_PATTERN.test(rawKey)) {
    return { code: -32600, message: "Invalid API key format" };
  }

  const keyHash = sha256(rawKey);

  const apiKey = await db.apiKey.findUnique({
    where: { key: keyHash },
    include: { user: true },
  });

  if (!apiKey) {
    return { code: -32600, message: "API key not found" };
  }

  if (!apiKey.isActive) {
    return { code: -32600, message: "API key has been revoked" };
  }

  // Update lastUsedAt (fire-and-forget)
  db.apiKey
    .update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
    .catch(() => {});

  return {
    user: { id: apiKey.user.id, plan: apiKey.user.plan },
    apiKey: { id: apiKey.id },
  };
}

// Type guard to check if auth result is an error
export function isAuthError(result: AuthResult | AuthError): result is AuthError {
  return "code" in result && "message" in result && !("user" in result);
}
