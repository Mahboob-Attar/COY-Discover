import type { PublicProfile } from "./profile";

/** A confirmed, mutual match, seen from the logged-in user's side. */
export interface MatchSummary {
  id: string;
  createdAt: string;
  profile: PublicProfile;
}
