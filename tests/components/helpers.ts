import type { MatchSummary } from "@/types/match";
import type { PublicProfile } from "@/types/profile";

export function makeProfile(
  id: string,
  name: string,
  overrides: Partial<PublicProfile> = {},
): PublicProfile {
  return {
    id,
    name,
    age: 25,
    photo: `/images/profiles/${id}.svg`,
    bio: `${name} likes long walks and short emails.`,
    location: "Bengaluru",
    interests: ["Coffee", "Travel"],
    ...overrides,
  };
}

export function makeMatch(profile: PublicProfile): MatchSummary {
  return { id: `match_${profile.id}`, createdAt: "2026-11-28T10:00:00.000Z", profile };
}

type Handler = (init?: RequestInit) => Response | Promise<Response>;

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Stubs global fetch with per-path handlers and records every call. */
export function mockApi(handlers: Record<string, Handler>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const path = url.split("?")[0] ?? url;
    const handler = handlers[path];
    if (!handler) throw new Error(`Unhandled request: ${url}`);
    return handler(init);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}
