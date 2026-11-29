import { DEMO_USER_ID } from "@/lib/constants";
import type { MatchSummary } from "@/types/match";
import type { PublicProfile } from "@/types/profile";
import type { SwipeResult } from "@/types/swipe";
import { jsonRequest, rawRequest, read } from "../helpers/api";
import { createTestDatabase, createUsers, seedSwipe, type TestDatabase } from "../helpers/db";

let db: TestDatabase;
let routes: Awaited<ReturnType<typeof loadRoutes>>;

/** Loads the route handlers fresh, pointed at the test database (like a server restart). */
async function loadRoutes() {
  vi.resetModules();
  process.env.DATABASE_URL = db.url;
  return {
    feed: await import("@/app/api/feed/route"),
    swipe: await import("@/app/api/swipe/route"),
    matches: await import("@/app/api/matches/route"),
    prisma: await import("@/lib/prisma"),
  };
}

const getFeed = (query = "") => routes.feed.GET(jsonRequest(`/api/feed${query}`, "GET"));
const getMatches = () => routes.matches.GET();
const postSwipe = (body: unknown) => routes.swipe.POST(jsonRequest("/api/swipe", "POST", body));

beforeEach(async () => {
  db = createTestDatabase();
  await createUsers(db.client, [DEMO_USER_ID, "alex", "blake", "casey", "drew"]);
  routes = await loadRoutes();
});

afterEach(async () => {
  await routes.prisma.prisma.$disconnect();
  await db.cleanup();
});

describe("GET /api/feed", () => {
  it("returns public profiles, excluding the logged-in user", async () => {
    const { status, body } = await read<PublicProfile[]>(await getFeed());

    expect(status).toBe(200);
    expect(body.success).toBe(true);
    if (!body.success) return;
    expect(body.data.map((p) => p.id)).toEqual(["alex", "blake", "casey", "drew"]);
    expect(body.data[0]).toEqual({
      id: "alex",
      name: "User alex",
      age: 22,
      photo: "/images/profiles/alex.svg",
      bio: "Bio for alex",
      location: "Bengaluru",
      interests: ["Coffee", "Travel"],
    });
  });

  it("is not cacheable", async () => {
    expect((await getFeed()).headers.get("cache-control")).toBe("no-store");
  });

  it("supports a limit and cursor", async () => {
    const first = await read<PublicProfile[]>(await getFeed("?limit=2"));
    expect(first.body.success && first.body.data.map((p) => p.id)).toEqual(["alex", "blake"]);
    const cursor = first.body.success ? (first.body.meta?.nextCursor as string) : "";
    expect(cursor).toBe("blake");

    const second = await read<PublicProfile[]>(await getFeed(`?limit=2&cursor=${cursor}`));
    expect(second.body.success && second.body.data.map((p) => p.id)).toEqual(["casey", "drew"]);
    expect(second.body.success && second.body.meta?.nextCursor).toBeNull();
  });

  it("rejects an invalid limit with 400", async () => {
    const { status, body } = await read<unknown>(await getFeed("?limit=-3"));
    expect(status).toBe(400);
    expect(body.success).toBe(false);
  });

  it("never reveals who liked the user", async () => {
    await seedSwipe(db.client, "alex", DEMO_USER_ID, "LIKE");
    await seedSwipe(db.client, "casey", DEMO_USER_ID, "LIKE");
    await seedSwipe(db.client, "blake", DEMO_USER_ID, "PASS");

    const response = await getFeed();
    const text = await response.text();
    const parsed = JSON.parse(text) as { data: Record<string, unknown>[] };

    expect(parsed.data.map((p) => p.id)).toEqual(["alex", "blake", "casey", "drew"]);
    for (const profile of parsed.data) {
      expect(Object.keys(profile).sort()).toEqual(
        ["age", "bio", "id", "interests", "location", "name", "photo"].sort(),
      );
    }
    expect(text.toLowerCase()).not.toMatch(/liked|likes|swipe|count/);
  });
});

describe("POST /api/swipe", () => {
  it("records a like with no match when it is one-sided", async () => {
    const { status, body } = await read<SwipeResult>(
      await postSwipe({ targetUserId: "alex", action: "LIKE" }),
    );

    expect(status).toBe(201);
    expect(body).toEqual({
      success: true,
      data: { swiped: true, alreadySwiped: false, action: "LIKE", isMatch: false, match: null },
    });
  });

  it("records a pass", async () => {
    const { status, body } = await read<SwipeResult>(
      await postSwipe({ targetUserId: "alex", action: "PASS" }),
    );
    expect(status).toBe(201);
    expect(body.success && body.data).toMatchObject({
      action: "PASS",
      isMatch: false,
      match: null,
    });
  });

  it("creates a match when the other person already liked the user", async () => {
    await seedSwipe(db.client, "blake", DEMO_USER_ID, "LIKE");

    const { status, body } = await read<SwipeResult>(
      await postSwipe({ targetUserId: "blake", action: "LIKE" }),
    );

    expect(status).toBe(201);
    expect(body.success && body.data.isMatch).toBe(true);
    expect(body.success && body.data.match?.profile).toMatchObject({
      id: "blake",
      name: "User blake",
    });
  });

  it("does not create a match when the user passes", async () => {
    await seedSwipe(db.client, "blake", DEMO_USER_ID, "LIKE");
    const { body } = await read<SwipeResult>(
      await postSwipe({ targetUserId: "blake", action: "PASS" }),
    );
    expect(body.success && body.data).toMatchObject({ isMatch: false, match: null });
  });

  it("removes the swiped profile from the feed", async () => {
    await postSwipe({ targetUserId: "alex", action: "LIKE" });
    await postSwipe({ targetUserId: "blake", action: "PASS" });

    const { body } = await read<PublicProfile[]>(await getFeed());
    expect(body.success && body.data.map((p) => p.id)).toEqual(["casey", "drew"]);
  });

  it("treats a repeated identical request idempotently", async () => {
    await postSwipe({ targetUserId: "alex", action: "LIKE" });
    const { status, body } = await read<SwipeResult>(
      await postSwipe({ targetUserId: "alex", action: "LIKE" }),
    );

    expect(status).toBe(200);
    expect(body.success && body.data.alreadySwiped).toBe(true);
    expect(await db.client.swipe.count({ where: { swiperId: DEMO_USER_ID } })).toBe(1);
  });

  it("returns 409 when the user tries to change an earlier decision", async () => {
    await postSwipe({ targetUserId: "alex", action: "PASS" });
    const { status, body } = await read<unknown>(
      await postSwipe({ targetUserId: "alex", action: "LIKE" }),
    );

    expect(status).toBe(409);
    expect(!body.success && body.error.code).toBe("ALREADY_SWIPED");
  });

  it("rejects swiping on yourself with 400", async () => {
    const { status, body } = await read<unknown>(
      await postSwipe({ targetUserId: DEMO_USER_ID, action: "LIKE" }),
    );
    expect(status).toBe(400);
    expect(!body.success && body.error.code).toBe("SELF_SWIPE");
  });

  it("returns 404 for a profile that does not exist", async () => {
    const { status, body } = await read<unknown>(
      await postSwipe({ targetUserId: "nobody", action: "LIKE" }),
    );
    expect(status).toBe(404);
    expect(!body.success && body.error.code).toBe("USER_NOT_FOUND");
  });

  it.each([
    ["an invalid action", { targetUserId: "alex", action: "SUPERLIKE" }],
    ["a missing action", { targetUserId: "alex" }],
    ["a missing target", { action: "LIKE" }],
    ["a spoofed swiper", { targetUserId: "alex", action: "LIKE", swiperId: "blake" }],
  ])("rejects %s with 400", async (_label, payload) => {
    const { status, body } = await read<unknown>(await postSwipe(payload));
    expect(status).toBe(400);
    expect(!body.success && body.error.code).toBe("VALIDATION_ERROR");
    expect(await db.client.swipe.count()).toBe(0);
  });

  it("rejects a body that is not JSON with 400", async () => {
    const response = await routes.swipe.POST(rawRequest("/api/swipe", "POST", "{nope"));
    expect(response.status).toBe(400);
  });

  it("gives a pass on a user who liked you the same response as any other pass", async () => {
    await seedSwipe(db.client, "alex", DEMO_USER_ID, "LIKE");
    const likedYou = await read<SwipeResult>(
      await postSwipe({ targetUserId: "alex", action: "PASS" }),
    );
    const didNot = await read<SwipeResult>(
      await postSwipe({ targetUserId: "blake", action: "PASS" }),
    );
    expect(likedYou).toEqual(didNot);
  });

  it("survives a burst of simultaneous identical requests", async () => {
    await seedSwipe(db.client, "casey", DEMO_USER_ID, "LIKE");
    const responses = await Promise.all(
      Array.from({ length: 15 }, () => postSwipe({ targetUserId: "casey", action: "LIKE" })),
    );
    const results = await Promise.all(responses.map((r) => read<SwipeResult>(r)));

    expect(results.every((r) => r.status === 200 || r.status === 201)).toBe(true);
    expect(results.every((r) => r.body.success && r.body.data.isMatch)).toBe(true);
    expect(await db.client.match.count()).toBe(1);
    expect(await db.client.swipe.count({ where: { swiperId: DEMO_USER_ID } })).toBe(1);
  });
});

describe("GET /api/matches", () => {
  it("returns an empty list when there are no matches", async () => {
    const { status, body } = await read<MatchSummary[]>(await getMatches());
    expect(status).toBe(200);
    expect(body).toEqual({ success: true, data: [], meta: { count: 0 } });
  });

  it("scenario 5: does not list someone who only liked the user", async () => {
    await seedSwipe(db.client, "alex", DEMO_USER_ID, "LIKE");
    const { body } = await read<MatchSummary[]>(await getMatches());
    expect(body.success && body.data).toEqual([]);
  });

  it("does not list someone the user liked who has not liked back", async () => {
    await postSwipe({ targetUserId: "alex", action: "LIKE" });
    const { body } = await read<MatchSummary[]>(await getMatches());
    expect(body.success && body.data).toEqual([]);
  });

  it("lists mutual matches, newest first, with public profiles", async () => {
    await seedSwipe(db.client, "alex", DEMO_USER_ID, "LIKE");
    await seedSwipe(db.client, "casey", DEMO_USER_ID, "LIKE");
    await postSwipe({ targetUserId: "alex", action: "LIKE" });
    await postSwipe({ targetUserId: "casey", action: "LIKE" });
    await db.client.match.updateMany({
      where: { OR: [{ userAId: "alex" }, { userBId: "alex" }] },
      data: { createdAt: new Date("2026-01-01T00:00:00Z") },
    });
    await db.client.match.updateMany({
      where: { OR: [{ userAId: "casey" }, { userBId: "casey" }] },
      data: { createdAt: new Date("2026-02-01T00:00:00Z") },
    });

    const { body } = await read<MatchSummary[]>(await getMatches());
    expect(body.success && body.data.map((m) => m.profile.id)).toEqual(["casey", "alex"]);
    expect(body.success && body.meta?.count).toBe(2);
    const first = body.success ? body.data[0] : undefined;
    expect(Object.keys(first?.profile ?? {}).sort()).toEqual(
      ["age", "bio", "id", "interests", "location", "name", "photo"].sort(),
    );
  });
});

describe("persistence", () => {
  it("scenario 6: swipes and matches survive a restart of the server", async () => {
    await seedSwipe(db.client, "alex", DEMO_USER_ID, "LIKE");
    await postSwipe({ targetUserId: "alex", action: "LIKE" });
    await postSwipe({ targetUserId: "blake", action: "PASS" });
    await postSwipe({ targetUserId: "casey", action: "LIKE" });

    // Close the connection and load every module again, as if the process had restarted.
    await routes.prisma.prisma.$disconnect();
    routes = await loadRoutes();

    const feed = await read<PublicProfile[]>(await getFeed());
    expect(feed.body.success && feed.body.data.map((p) => p.id)).toEqual(["drew"]);

    const matches = await read<MatchSummary[]>(await getMatches());
    expect(matches.body.success && matches.body.data.map((m) => m.profile.id)).toEqual(["alex"]);

    const repeat = await read<SwipeResult>(
      await postSwipe({ targetUserId: "alex", action: "LIKE" }),
    );
    expect(repeat.body.success && repeat.body.data).toMatchObject({
      alreadySwiped: true,
      isMatch: true,
    });
  });
});
