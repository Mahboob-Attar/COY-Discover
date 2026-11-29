import { jsonRequest, read } from "../helpers/api";

describe("unexpected failures", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock("@/services/swipe.service");
    vi.doUnmock("@/services/feed.service");
    vi.doUnmock("@/services/match.service");
  });

  it("returns a generic 500 and hides internal details when the database fails", async () => {
    const secret = "SQLITE_CORRUPT: /var/data/private.db is malformed";
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.resetModules();
    vi.doMock("@/services/swipe.service", () => ({
      recordSwipe: () => Promise.reject(new Error(secret)),
    }));
    vi.doMock("@/services/feed.service", () => ({
      getFeed: () => Promise.reject(new Error(secret)),
    }));
    vi.doMock("@/services/match.service", () => ({
      getMatches: () => Promise.reject(new Error(secret)),
    }));

    const { POST } = await import("@/app/api/swipe/route");
    const feed = await import("@/app/api/feed/route");
    const matches = await import("@/app/api/matches/route");

    const responses = [
      await POST(jsonRequest("/api/swipe", "POST", { targetUserId: "x", action: "LIKE" })),
      await feed.GET(jsonRequest("/api/feed", "GET")),
      await matches.GET(),
    ];

    for (const response of responses) {
      const { status, body } = await read<unknown>(response);
      expect(status).toBe(500);
      expect(body).toEqual({
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." },
      });
      expect(JSON.stringify(body)).not.toContain("SQLITE");
    }
  });
});
