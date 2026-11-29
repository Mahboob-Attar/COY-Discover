import Database from "better-sqlite3";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createPrismaClient } from "@/lib/prisma";
import type { PrismaClient } from "@/generated/prisma/client";

const MIGRATIONS_DIR = path.join(process.cwd(), "prisma", "migrations");

/** Applies every prisma/migrations/<name>/migration.sql, in order, to a SQLite file. */
export function applyMigrations(file: string): void {
  const sqlite = new Database(file);
  try {
    const folders = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    for (const folder of folders) {
      sqlite.exec(readFileSync(path.join(MIGRATIONS_DIR, folder, "migration.sql"), "utf8"));
    }
  } finally {
    sqlite.close();
  }
}

export interface TestDatabase {
  url: string;
  file: string;
  client: PrismaClient;
  cleanup: () => Promise<void>;
}

/** A fresh, isolated SQLite database with the real schema applied. */
export function createTestDatabase(): TestDatabase {
  const dir = mkdtempSync(path.join(tmpdir(), "coy-test-"));
  const file = path.join(dir, "test.db");
  applyMigrations(file);
  const url = `file:${file}`;
  const client = createPrismaClient(url);

  return {
    url,
    file,
    client,
    cleanup: async () => {
      await client.$disconnect();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export function createUsers(client: PrismaClient, ids: string[]) {
  return client.user.createMany({
    data: ids.map((id, index) => ({
      id,
      name: `User ${id}`,
      age: 21 + index,
      photo: `/images/profiles/${id}.svg`,
      bio: `Bio for ${id}`,
      location: "Bengaluru",
      interests: JSON.stringify(["Coffee", "Travel"]),
    })),
  });
}

/** Records a swipe directly, bypassing the service. Used to arrange test state. */
export function seedSwipe(
  client: PrismaClient,
  swiperId: string,
  targetUserId: string,
  action: "LIKE" | "PASS",
) {
  return client.swipe.create({ data: { swiperId, targetUserId, action } });
}
