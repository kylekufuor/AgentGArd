import crypto from "crypto";
import { prisma } from "./prisma";

const ENCRYPTION_KEY = process.env.API_KEY_ENCRYPTION_SECRET ?? "agentgard-dev-encryption-key-32b!";

export function generateRawKey(env: "LIVE" | "TEST"): string {
  const prefix = env === "LIVE" ? "ag_live_" : "ag_test_";
  return prefix + crypto.randomBytes(16).toString("hex");
}

export function hashKey(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function previewKey(raw: string): string {
  return raw.slice(-4);
}

export function encryptKey(raw: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, "agentgard-salt", 32);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(raw, "utf8", "hex");
  encrypted += cipher.final("hex");
  return iv.toString("hex") + ":" + encrypted;
}

export function decryptKey(encrypted: string): string {
  const [ivHex, data] = encrypted.split(":");
  const iv = Buffer.from(ivHex, "hex");
  const key = crypto.scryptSync(ENCRYPTION_KEY, "agentgard-salt", 32);
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(data, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export async function createApiKey({
  clerkId,
  name,
  environment,
}: {
  clerkId: string;
  name: string;
  environment: "LIVE" | "TEST";
}) {
  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) throw new Error("User not found");

  const raw = generateRawKey(environment);
  const hashed = hashKey(raw);
  const preview = previewKey(raw);
  const encrypted = encryptKey(raw);

  const key = await prisma.apiKey.create({
    data: {
      userId: user.id,
      name,
      key: hashed,
      encryptedKey: encrypted,
      keyPreview: preview,
      environment,
    },
  });

  // Auto-create default threat config
  await prisma.apiKeyThreatConfig.create({
    data: { apiKeyId: key.id },
  });

  return { id: key.id, raw, preview };
}

export async function revokeApiKey(keyId: string, clerkId: string) {
  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) throw new Error("User not found");

  const key = await prisma.apiKey.findFirst({
    where: { id: keyId, userId: user.id, isActive: true },
  });
  if (!key) throw new Error("Key not found");

  const activeCount = await prisma.apiKey.count({
    where: { userId: user.id, isActive: true },
  });
  if (activeCount <= 1) throw new Error("Cannot delete your only API key");

  await prisma.apiKey.update({
    where: { id: keyId },
    data: { isActive: false },
  });
}
