import { prisma } from "@/lib/prisma";
import { listMatchesForUser } from "@/repositories/match.repository";
import { toPublicProfile } from "@/repositories/profile.repository";
import type { Db } from "@/repositories/db";
import type { MatchSummary } from "@/types/match";

/** Mutual matches only. This reads the Match table and never the Swipe table. */
export async function getMatches(userId: string, db: Db = prisma): Promise<MatchSummary[]> {
  const rows = await listMatchesForUser(db, userId);
  return rows.map(({ match, partner }) => ({
    id: match.id,
    createdAt: match.createdAt.toISOString(),
    profile: toPublicProfile(partner),
  }));
}
