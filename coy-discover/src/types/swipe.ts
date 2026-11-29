import type { SWIPE_ACTIONS } from "@/lib/constants";
import type { MatchSummary } from "./match";

export type SwipeAction = (typeof SWIPE_ACTIONS)[number];

export interface SwipeResult {
  swiped: true;
  /** True when this exact swipe had already been recorded (idempotent replay). */
  alreadySwiped: boolean;
  action: SwipeAction;
  isMatch: boolean;
  match: MatchSummary | null;
}
