import type { User } from "@/generated/prisma/client";
import type { PublicProfile } from "@/types/profile";
import type { Db } from "./db";

function parseInterests(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {
    // Fall through: corrupt data should degrade to "no interests", not crash the feed.
  }
  return [];
}

/**
 * The single place where a database row becomes a public profile.
 * Fields are copied one by one (an allowlist) so nothing private can leak by accident.
 */
export function toPublicProfile(user: User): PublicProfile {
  return {
    id: user.id,
    name: user.name,
    age: user.age,
    photo: user.photo,
    bio: user.bio,
    location: user.location,
    interests: parseInterests(user.interests),
  };
}

export async function profileExists(db: Db, id: string): Promise<boolean> {
  const count = await db.user.count({ where: { id } });
  return count > 0;
}

/**
 * Profiles the viewer has not swiped on, in stable id order (keyset pagination).
 * The order is deliberately neutral: nothing about who liked the viewer influences it.
 * Anyone already matched with the viewer is excluded as a safety net, even if the
 * swipe row were somehow missing.
 */
export async function findUnswipedProfiles(
  db: Db,
  viewerId: string,
  options: { limit: number; cursor?: string },
): Promise<User[]> {
  return db.user.findMany({
    where: {
      id: { not: viewerId, ...(options.cursor ? { gt: options.cursor } : {}) },
      swipesReceived: { none: { swiperId: viewerId } },
      matchesAsA: { none: { userBId: viewerId } },
      matchesAsB: { none: { userAId: viewerId } },
    },
    orderBy: { id: "asc" },
    take: options.limit,
  });
}
