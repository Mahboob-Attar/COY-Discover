import { feedQuerySchema, swipeBodySchema } from "@/lib/validation";

describe("swipeBodySchema", () => {
  it("accepts LIKE and PASS", () => {
    expect(swipeBodySchema.parse({ targetUserId: "user_1", action: "LIKE" }).action).toBe("LIKE");
    expect(swipeBodySchema.parse({ targetUserId: "user_1", action: "PASS" }).action).toBe("PASS");
  });

  it.each([
    ["lowercase action", { targetUserId: "u", action: "like" }],
    ["unknown action", { targetUserId: "u", action: "SUPERLIKE" }],
    ["missing action", { targetUserId: "u" }],
    ["missing target", { action: "LIKE" }],
    ["blank target", { targetUserId: "   ", action: "LIKE" }],
    ["non-string target", { targetUserId: 42, action: "LIKE" }],
    ["unexpected extra field", { targetUserId: "u", action: "LIKE", swiperId: "x" }],
  ])("rejects %s", (_label, body) => {
    expect(swipeBodySchema.safeParse(body).success).toBe(false);
  });

  it("rejects non-object bodies", () => {
    expect(swipeBodySchema.safeParse(null).success).toBe(false);
    expect(swipeBodySchema.safeParse("LIKE").success).toBe(false);
  });
});

describe("feedQuerySchema", () => {
  it("applies the default limit", () => {
    expect(feedQuerySchema.parse({}).limit).toBe(20);
  });

  it("coerces numeric strings and rejects out-of-range values", () => {
    expect(feedQuerySchema.parse({ limit: "5" }).limit).toBe(5);
    expect(feedQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
    expect(feedQuerySchema.safeParse({ limit: "51" }).success).toBe(false);
    expect(feedQuerySchema.safeParse({ limit: "abc" }).success).toBe(false);
  });
});
