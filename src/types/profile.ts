/**
 * The only user fields that ever leave the server.
 * Anything not listed here (swipe state, like counts, timestamps) is private.
 */
export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  location: string;
  interests: string[];
}

export interface FeedPage {
  profiles: PublicProfile[];
  nextCursor: string | null;
}
