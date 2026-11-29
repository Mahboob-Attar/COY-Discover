import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createMatchIfAbsent, findMatch } from "@/repositories/match.repository";
import { profileExists, toPublicProfile } from "@/repositories/profile.repository";
import { createSwipe, findSwipe, hasLiked } from "@/repositories/swipe.repository";
import type { Db } from "@/repositories/db";
import type { MatchSummary } from "@/types/match";
import type { SwipeAction, SwipeResult } from "@/types/swipe";
import type { PrismaClient } from "@/generated/prisma/client";

export interface SwipeInput {
  targetUserId: string;
  action: SwipeAction;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

async function toMatchSummary(
  db: Db,
  matchId: string,
  createdAt: Date,
  targetUserId: string,
): Promise<MatchSummary> {
  const target = await db.user.findUniqueOrThrow({ where: { id: targetUserId } });
  return { id: matchId, createdAt: createdAt.toISOString(), profile: toPublicProfile(target) };
}

/**
 * Handles a repeat of a swipe that is already stored.
 *  - Same action: idempotent replay, returns the original outcome (so a retried request after a
 *    network timeout still shows the match screen).
 *  - Different action: swipes are final, so this is a conflict.
 */
async function replayExistingSwipe(
  db: Db,
  swiperId: string,
  input: SwipeInput,
  existingAction: string,
): Promise<SwipeResult> {
  if (existingAction !== input.action) {
    throw new AppError("ALREADY_SWIPED", "You have already swiped on this profile.");
  }

  const match = input.action === "LIKE" ? await findMatch(db, swiperId, input.targetUserId) : null;

  return {
    swiped: true,
    alreadySwiped: true,
    action: input.action,
    isMatch: match !== null,
    match: match ? await toMatchSummary(db, match.id, match.createdAt, input.targetUserId) : null,
  };
}

async function runSwipe(
  client: PrismaClient,
  swiperId: string,
  input: SwipeInput,
): Promise<SwipeResult> {
  return client.$transaction(async (tx) => {
    const existing = await findSwipe(tx, swiperId, input.targetUserId);
    if (existing) {
      return replayExistingSwipe(tx, swiperId, input, existing.action);
    }

    await createSwipe(tx, swiperId, input.targetUserId, input.action);

    if (input.action === "PASS") {
      return { swiped: true, alreadySwiped: false, action: "PASS", isMatch: false, match: null };
    }

    // The reciprocal check runs inside the same transaction as the insert above.
    const otherLikedUs = await hasLiked(tx, input.targetUserId, swiperId);
    if (!otherLikedUs) {
      return { swiped: true, alreadySwiped: false, action: "LIKE", isMatch: false, match: null };
    }

    const match = await createMatchIfAbsent(tx, swiperId, input.targetUserId);
    return {
      swiped: true,
      alreadySwiped: false,
      action: "LIKE",
      isMatch: true,
      match: await toMatchSummary(tx, match.id, match.createdAt, input.targetUserId),
    };
  });
}

/**
 * Records a LIKE or PASS and creates a match if (and only if) the target has already liked
 * the swiper. The response never says anything about the target's swipe except through `match`,
 * which exists only when the like is mutual.
 */
export async function recordSwipe(
  swiperId: string,
  input: SwipeInput,
  client: PrismaClient = prisma,
): Promise<SwipeResult> {
  if (swiperId === input.targetUserId) {
    throw new AppError("SELF_SWIPE", "You cannot swipe on your own profile.");
  }

  if (!(await profileExists(client, input.targetUserId))) {
    throw new AppError("USER_NOT_FOUND", "That profile does not exist.");
  }

  try {
    return await runSwipe(client, swiperId, input);
  } catch (error) {
    // Two identical requests raced past the existence check and one hit the unique index.
    // The data is consistent; running again takes the idempotent-replay path.
    if (isUniqueViolation(error)) {
      return runSwipe(client, swiperId, input);
    }
    throw error;
  }
}
