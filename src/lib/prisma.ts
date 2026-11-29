import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

const DEFAULT_URL = "file:./dev.db";

export function createPrismaClient(url: string = process.env.DATABASE_URL ?? DEFAULT_URL) {
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

// In development, Next.js re-evaluates modules on every edit. Keep one client on globalThis
// so hot reloads do not open a new database connection each time.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const isDevelopment = process.env.NODE_ENV === "development";

export const prisma = (isDevelopment ? globalForPrisma.prisma : undefined) ?? createPrismaClient();

if (isDevelopment) {
  globalForPrisma.prisma = prisma;
}
