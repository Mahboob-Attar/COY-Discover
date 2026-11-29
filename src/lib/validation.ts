import { z } from "zod";
import { FEED_DEFAULT_LIMIT, FEED_MAX_LIMIT, SWIPE_ACTIONS } from "./constants";

export const swipeBodySchema = z
  .object({
    targetUserId: z.string().trim().min(1, "targetUserId is required").max(100),
    action: z.enum(SWIPE_ACTIONS, { message: "action must be LIKE or PASS" }),
  })
  .strict();

export type SwipeBody = z.infer<typeof swipeBodySchema>;

export const feedQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(FEED_MAX_LIMIT).default(FEED_DEFAULT_LIMIT),
  cursor: z.string().trim().min(1).max(100).optional(),
});

export type FeedQuery = z.infer<typeof feedQuerySchema>;
