import { toPublicProfile } from "@/repositories/profile.repository";
import type { User } from "@/generated/prisma/client";

const row: User = {
  id: "user_1",
  name: "Aanya",
  age: 24,
  photo: "/images/profiles/user_1.svg",
  bio: "Hello",
  location: "Bengaluru",
  interests: JSON.stringify(["Pottery", "Coffee"]),
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

describe("toPublicProfile", () => {
  it("returns exactly the public fields and nothing else", () => {
    const profile = toPublicProfile({ ...row, secret: "leak", likedYou: true } as User);
    expect(Object.keys(profile).sort()).toEqual(
      ["age", "bio", "id", "interests", "location", "name", "photo"].sort(),
    );
  });

  it("parses interests", () => {
    expect(toPublicProfile(row).interests).toEqual(["Pottery", "Coffee"]);
  });

  it.each([["not json"], ['{"a":1}'], ["null"], ['[1,"ok",null]']])(
    "tolerates corrupt interests %s",
    (raw) => {
      const interests = toPublicProfile({ ...row, interests: raw }).interests;
      expect(Array.isArray(interests)).toBe(true);
      expect(interests.every((item) => typeof item === "string")).toBe(true);
    },
  );
});
