import { getFeed } from "@/services/feed.service";
import { getMatches } from "@/services/match.service";
import { recordSwipe } from "@/services/swipe.service";
import { createTestDatabase, createUsers, seedSwipe, type TestDatabase } from "../helpers/db";

let db: TestDatabase;
const ME = "me";
const others = ["u01", "u02", "u03", "u04", "u05"];

beforeEach(async () => {
  db = createTestDatabase();
  await createUsers(db.client, [ME, ...others]);
});

afterEach(async () => {
  await db.cleanup();
});

describe("getFeed", () => {
  it("excludes the viewer and returns everyone else in stable order", async () => {
    const { profiles } = await getFeed(ME, { limit: 20 }, db.client);
    expect(profiles.map((p) => p.id)).toEqual(others);
  });

  it("excludes profiles the viewer already swiped on, whichever way", async () => {
    await recordSwipe(ME, { targetUserId: "u01", action: "LIKE" }, db.client);
    await recordSwipe(ME, { targetUserId: "u02", action: "PASS" }, db.client);

    const { profiles } = await getFeed(ME, { limit: 20 }, db.client);
    expect(profiles.map((p) => p.id)).toEqual(["u03", "u04", "u05"]);
  });

  it("does not exclude profiles that merely swiped on the viewer", async () => {
    await seedSwipe(db.client, "u01", ME, "LIKE");
    const { profiles } = await getFeed(ME, { limit: 20 }, db.client);
    expect(profiles.map((p) => p.id)).toContain("u01");
  });

  it("returns only public fields", async () => {
    await seedSwipe(db.client, "u01", ME, "LIKE");
    const { profiles } = await getFeed(ME, { limit: 20 }, db.client);
    for (const profile of profiles) {
      expect(Object.keys(profile).sort()).toEqual(
        ["age", "bio", "id", "interests", "location", "name", "photo"].sort(),
      );
    }
  });

  it("is ordered identically whether or not someone liked the viewer", async () => {
    const before = (await getFeed(ME, { limit: 20 }, db.client)).profiles.map((p) => p.id);
    await seedSwipe(db.client, "u04", ME, "LIKE");
    await seedSwipe(db.client, "u02", ME, "LIKE");
    const after = (await getFeed(ME, { limit: 20 }, db.client)).profiles.map((p) => p.id);
    expect(after).toEqual(before);
  });

  it("paginates with a stable cursor and reports when there is no more", async () => {
    const first = await getFeed(ME, { limit: 2 }, db.client);
    expect(first.profiles.map((p) => p.id)).toEqual(["u01", "u02"]);
    expect(first.nextCursor).toBe("u02");

    const second = await getFeed(ME, { limit: 2, cursor: first.nextCursor! }, db.client);
    expect(second.profiles.map((p) => p.id)).toEqual(["u03", "u04"]);

    const third = await getFeed(ME, { limit: 2, cursor: second.nextCursor! }, db.client);
    expect(third.profiles.map((p) => p.id)).toEqual(["u05"]);
    expect(third.nextCursor).toBeNull();
  });

  it("returns an empty page once everyone has been swiped", async () => {
    for (const id of others) {
      await recordSwipe(ME, { targetUserId: id, action: "PASS" }, db.client);
    }
    const page = await getFeed(ME, { limit: 20 }, db.client);
    expect(page).toEqual({ profiles: [], nextCursor: null });
  });

  it("does not show someone the viewer is already matched with, even if the swipe row is missing", async () => {
    await db.client.match.create({ data: { userAId: "me", userBId: "u03" } });
    const { profiles } = await getFeed(ME, { limit: 20 }, db.client);
    expect(profiles.map((p) => p.id)).not.toContain("u03");
  });
});

describe("getMatches", () => {
  it("scenario 5: one-sided likes never appear", async () => {
    await seedSwipe(db.client, "u01", ME, "LIKE"); // they liked me
    await recordSwipe(ME, { targetUserId: "u02", action: "LIKE" }, db.client); // I liked them

    expect(await getMatches(ME, db.client)).toEqual([]);
  });

  it("lists only mutual matches, with public profile data", async () => {
    await seedSwipe(db.client, "u01", ME, "LIKE");
    await recordSwipe(ME, { targetUserId: "u01", action: "LIKE" }, db.client);

    const matches = await getMatches(ME, db.client);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.profile).toMatchObject({ id: "u01", name: "User u01" });
    expect(Object.keys(matches[0]!.profile).sort()).toEqual(
      ["age", "bio", "id", "interests", "location", "name", "photo"].sort(),
    );
  });

  it("lists matches newest first, regardless of which side is user A", async () => {
    for (const [index, id] of ["u05", "u01", "u03"].entries()) {
      await seedSwipe(db.client, id, ME, "LIKE");
      await recordSwipe(ME, { targetUserId: id, action: "LIKE" }, db.client);
      // Spread timestamps so ordering is deterministic.
      await db.client.match.updateMany({
        where: { OR: [{ userAId: id }, { userBId: id }] },
        data: { createdAt: new Date(Date.UTC(2026, 0, 1 + index)) },
      });
    }

    const ids = (await getMatches(ME, db.client)).map((m) => m.profile.id);
    expect(ids).toEqual(["u03", "u01", "u05"]);
  });

  it("does not return other people's matches", async () => {
    await db.client.match.create({ data: { userAId: "u01", userBId: "u02" } });
    expect(await getMatches(ME, db.client)).toEqual([]);
  });

  it("returns an empty array when there are no matches", async () => {
    expect(await getMatches(ME, db.client)).toEqual([]);
  });
});
