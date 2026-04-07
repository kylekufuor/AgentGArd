import { PrismaClient } from "@prisma/client";

const DB_URL = process.env.DATABASE_URL ?? "";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient; prismaDbUrl: string };

// If the URL changed (e.g. env update), discard the old client
if (globalForPrisma.prisma && globalForPrisma.prismaDbUrl !== DB_URL) {
  globalForPrisma.prisma.$disconnect();
  globalForPrisma.prisma = undefined as unknown as PrismaClient;
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient(
  DB_URL ? { datasources: { db: { url: DB_URL } } } : undefined
);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaDbUrl = DB_URL;
}
