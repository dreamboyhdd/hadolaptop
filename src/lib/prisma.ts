import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  sqliteWalInitialized?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Enable SQLite WAL (Write-Ahead Logging) + busy_timeout so concurrent reads & writes
 * (analytics, chat, orders) never trigger SQLITE_BUSY locks on VPS.
 */
export async function ensureSqliteWalMode(): Promise<void> {
  if (globalForPrisma.sqliteWalInitialized) return;
  const dbUrl = process.env.DATABASE_URL || "";
  if (!dbUrl.startsWith("file:")) {
    globalForPrisma.sqliteWalInitialized = true;
    return;
  }

  try {
    await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
    await prisma.$queryRawUnsafe("PRAGMA synchronous = NORMAL;");
    await prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");
    await prisma.$queryRawUnsafe("PRAGMA temp_store = MEMORY;");
    await prisma.$queryRawUnsafe("PRAGMA cache_size = -16000;");
    globalForPrisma.sqliteWalInitialized = true;
  } catch (err) {
    console.warn("[SQLite WAL] Could not apply WAL pragmas:", err);
  }
}
