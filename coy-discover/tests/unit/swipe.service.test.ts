import { AppError } from "@/lib/errors";
import { recordSwipe } from "@/services/swipe.service";
import { createTestDatabase, createUsers, seedSwipe, type TestDatabase } from "../helpers/db";

let db: TestDatabase;

beforeEach(async () => {
  db = createTestDatabase();
  await createUsers(db.client, ["a", "b", "c"]);
});

afterEach(async () => {
  await db.cleanup();
});

const like = (to: string) => ({ targetUserId: to, action: "LIKE" as const });
const pass = (to: string) => ({ targetUserId: to, action: "PASS" as const });

describe("recordSwipe: likes and passes", () => {
  it("scenario 1: a one-sided like stores the swipe and creates no match", async () => {
    const result = await recordSwipe("a", like("b"), db.client);

    expect(result).toMatchObject({
      swiped: true,
      alreadySwiped: false,
      isMatch: false,
      match: null,
    });
    expect(await db.client.swipe.count({ where: { swiperId: "a", targetUserId: "b" } })).toBe(1);
    expect(await db.client.match.count()).toBe(0);
  });

  it("records a pass and creates no match", async () => {
    const result = await recordSwipe("a", pass("b"), db.client);

    expect(result).toMatchObject({ action: "PASS", isMatch: false, match: null });
    const stored = await db.client.swipe.findFirstOrThrow({ where: { swiperId: "a" } });
    expect(stored.action).toBe("PASS");
  });
});

describe("recordSwipe: mutual matching", () => {
  it("scenario 2: liking someone who already liked you creates a match", async () => {
    await seedSwipe(db.client, "b", "a", "LIKE");

    const result = await recordSwipe("a", like("b"), db.client);

    expect(result.isMatch).toBe(true);
    expect(result.match?.profile.id).toBe("b");
    expect(result.match?.profile.name).toBe("User b");
    expect(await db.client.match.count()).toBe(1);
  });

  it("stores the match once per pair with ids in sorted order", async () => {
    await seedSwipe(db.client, "b", "a", "LIKE");
    await recordSwipe("a", like("b"), db.client);

    const match = await db.client.match.findFirstOrThrow();
    expect([match.userAId, match.userBId]).toEqual(["a", "b"]);
  });

  it("scenario 3: passing someone who liked you creates no match", async () => {
    await seedSwipe(db.client, "b", "a", "LIKE");

    const result = await recordSwipe("a", pass("b"), db.client);

    expect(result.isMatch).toBe(false);
    expect(await db.client.match.count()).toBe(0);
  });

  it("does not match when the other person passed on you", async () => {
    await seedSwipe(db.client, "b", "a", "PASS");

    const result = await recordSwipe("a", like("b"), db.client);

    expect(result.isMatch).toBe(false);
    expect(await db.client.match.count()).toBe(0);
  });

  it("does not leak the other person's swipe in the response", async () => {
    await seedSwipe(db.client, "b", "a", "LIKE");
    await seedSwipe(db.client, "c", "a", "PASS");

    const liked = await recordSwipe("a", pass("b"), db.client);
    const passed = await recordSwipe("a", pass("c"), db.client);

    // A pass on a person who liked you must look identical to a pass on a person who did not.
    expect(liked).toEqual(passed);
  });
});

describe("recordSwipe: validation and duplicates", () => {
  it("rejects swiping on yourself", async () => {
    await expect(recordSwipe("a", like("a"), db.client)).rejects.toMatchObject({
      code: "SELF_SWIPE",
      status: 400,
    });
    expect(await db.client.swipe.count()).toBe(0);
  });

  it("rejects a profile that does not exist", async () => {
    const error = await recordSwipe("a", like("ghost"), db.client).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: "USER_NOT_FOUND", status: 404 });
  });

  it("scenario 4: repeating the same swipe is idempotent", async () => {
    const first = await recordSwipe("a", like("b"), db.client);
    const second = await recordSwipe("a", like("b"), db.client);

    expect(first.alreadySwiped).toBe(false);
    expect(second.alreadySwiped).toBe(true);
    expect(await db.client.swipe.count({ where: { swiperId: "a" } })).toBe(1);
  });

  it("replays a match so a retried request still shows the match screen", async () => {
    await seedSwipe(db.client, "b", "a", "LIKE");
    const first = await recordSwipe("a", like("b"), db.client);
    const retry = await recordSwipe("a", like("b"), db.client);

    expect(retry.isMatch).toBe(true);
    expect(retry.match?.id).toBe(first.match?.id);
    expect(await db.client.match.count()).toBe(1);
  });

  it("rejects changing an earlier decision and keeps the stored action", async () => {
    await recordSwipe("a", pass("b"), db.client);

    await expect(recordSwipe("a", like("b"), db.client)).rejects.toMatchObject({
      code: "ALREADY_SWIPED",
      status: 409,
    });
    const stored = await db.client.swipe.findFirstOrThrow({ where: { swiperId: "a" } });
    expect(stored.action).toBe("PASS");
  });
});

describe("recordSwipe: concurrency", () => {
  it("scenario 7: two simultaneous reciprocal likes produce exactly one match", async () => {
    const [fromA, fromB] = await Promise.all([
      recordSwipe("a", like("b"), db.client),
      recordSwipe("b", like("a"), db.client),
    ]);

    expect(await db.client.match.count()).toBe(1);
    // Whichever request committed second sees the other's like and reports the match.
    expect([fromA.isMatch, fromB.isMatch].filter(Boolean)).toHaveLength(1);
  });

  it("handles many reciprocal pairs at once without duplicates or lost matches", async () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
    await createUsers(db.client, ids);
    const pairs = Array.from({ length: 6 }, (_, i) => [ids[i * 2]!, ids[i * 2 + 1]!] as const);

    await Promise.all(
      pairs.flatMap(([x, y]) => [
        recordSwipe(x, like(y), db.client),
        recordSwipe(y, like(x), db.client),
      ]),
    );

    expect(await db.client.match.count()).toBe(pairs.length);
  });

  it("collapses a burst of identical requests into one stored swipe", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => recordSwipe("a", like("b"), db.client)),
    );

    expect(await db.client.swipe.count({ where: { swiperId: "a", targetUserId: "b" } })).toBe(1);
    expect(results.filter((r) => !r.alreadySwiped)).toHaveLength(1);
  });

  it("a burst of identical requests against a mutual like yields one match, all reporting it", async () => {
    await seedSwipe(db.client, "b", "a", "LIKE");

    const results = await Promise.all(
      Array.from({ length: 10 }, () => recordSwipe("a", like("b"), db.client)),
    );

    expect(await db.client.match.count()).toBe(1);
    expect(results.every((r) => r.isMatch)).toBe(true);
  });
});

describe("database constraints (last line of defence)", () => {
  it("rejects a duplicate swipe row", async () => {
    await seedSwipe(db.client, "a", "b", "LIKE");
    await expect(seedSwipe(db.client, "a", "b", "PASS")).rejects.toThrow();
  });

  it("rejects a duplicate match row for the same pair", async () => {
    await db.client.match.create({ data: { userAId: "a", userBId: "b" } });
    await expect(
      db.client.match.create({ data: { userAId: "a", userBId: "b" } }),
    ).rejects.toThrow();
  });

  it("enforces foreign keys", async () => {
    await expect(seedSwipe(db.client, "a", "ghost", "LIKE")).rejects.toThrow();
  });
});
