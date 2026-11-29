import type { Swipe } from "@/generated/prisma/client";
import type { SwipeAction } from "@/types/swipe";
import type { Db } from "./db";

export function findSwipe(db: Db, swiperId: string, targetUserId: string): Promise<Swipe | null> {
  return db.swipe.findUnique({ where: { swiperId_targetUserId: { swiperId, targetUserId } } });
}

export function createSwipe(
  db: Db,
  swiperId: string,
  targetUserId: string,
  action: SwipeAction,
): Promise<Swipe> {
  return db.swipe.create({ data: { swiperId, targetUserId, action } });
}

/** True when `swiperId` has liked `targetUserId`. Server-side only; never exposed over the API. */
export async function hasLiked(db: Db, swiperId: string, targetUserId: string): Promise<boolean> {
  const swipe = await db.swipe.findUnique({
    where: { swiperId_targetUserId: { swiperId, targetUserId } },
    select: { action: true },
  });
  return swipe?.action === "LIKE";
}
