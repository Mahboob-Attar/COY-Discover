import type { Match, User } from "@/generated/prisma/client";
import type { Db } from "./db";

/** Matches are stored once per pair with the ids in sorted order. */
export function orderPair(a: string, b: string): { userAId: string; userBId: string } {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

export function findMatch(db: Db, a: string, b: string): Promise<Match | null> {
  const { userAId, userBId } = orderPair(a, b);
  return db.match.findUnique({ where: { userAId_userBId: { userAId, userBId } } });
}

/**
 * Create the match, or return the existing one. The unique (userAId, userBId) index makes
 * this safe under concurrency: two simultaneous attempts still produce a single row.
 */
export function createMatchIfAbsent(db: Db, a: string, b: string): Promise<Match> {
  const pair = orderPair(a, b);
  return db.match.upsert({
    where: { userAId_userBId: pair },
    update: {},
    create: pair,
  });
}

export type MatchWithPartner = { match: Match; partner: User };

/** Every match for the user, newest first, with the other person's row attached. */
export async function listMatchesForUser(db: Db, userId: string): Promise<MatchWithPartner[]> {
  const rows = await db.match.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    include: { userA: true, userB: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  return rows.map(({ userA, userB, ...match }) => ({
    match,
    partner: match.userAId === userId ? userB : userA,
  }));
}
