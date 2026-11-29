import { prisma } from "@/lib/prisma";
import { findUnswipedProfiles, toPublicProfile } from "@/repositories/profile.repository";
import type { Db } from "@/repositories/db";
import type { FeedQuery } from "@/lib/validation";
import type { FeedPage } from "@/types/profile";

/**
 * Returns the next page of profiles the viewer has not acted on.
 * It reads no like data at all, so there is nothing here that could reveal an incoming like.
 */
export async function getFeed(
  viewerId: string,
  query: FeedQuery,
  db: Db = prisma,
): Promise<FeedPage> {
  // Fetch one extra row to learn whether another page exists without a second query.
  const rows = await findUnswipedProfiles(db, viewerId, {
    limit: query.limit + 1,
    cursor: query.cursor,
  });

  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  const last = page.at(-1);

  return {
    profiles: page.map(toPublicProfile),
    nextCursor: hasMore && last ? last.id : null,
  };
}
