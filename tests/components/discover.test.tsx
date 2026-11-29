// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { DiscoverScreen } from "@/components/discover/DiscoverScreen";
import { jsonResponse, makeMatch, makeProfile, mockApi } from "./helpers";

const aanya = makeProfile("user_001", "Aanya");
const kabir = makeProfile("user_002", "Kabir");
const meera = makeProfile("user_003", "Meera");

const feed =
  (profiles = [aanya, kabir, meera], nextCursor: string | null = null) =>
  () =>
    jsonResponse({ success: true, data: profiles, meta: { nextCursor } });
const matchesEmpty = () => jsonResponse({ success: true, data: [], meta: { count: 0 } });
const swipeOk =
  (isMatch = false, profile = aanya) =>
  () =>
    jsonResponse(
      {
        success: true,
        data: {
          swiped: true,
          alreadySwiped: false,
          action: "LIKE",
          isMatch,
          match: isMatch ? makeMatch(profile) : null,
        },
      },
      201,
    );

/** The card on top is the last <article> in the deck (the one behind is rendered first). */
const topCard = () => screen.getAllByRole("article", { hidden: true }).at(-1)!;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("DiscoverScreen", () => {
  it("shows a loading state, then the first profile", async () => {
    mockApi({ "/api/feed": feed(), "/api/matches": matchesEmpty });
    render(<DiscoverScreen />);

    expect(screen.getByRole("status", { name: "Loading profiles" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Like Aanya" })).toBeInTheDocument();
    expect(within(topCard()).getByRole("heading", { name: /Aanya/ })).toBeInTheDocument();
  });

  it("sends a LIKE to the API and moves to the next profile", async () => {
    const { calls } = mockApi({
      "/api/feed": feed(),
      "/api/matches": matchesEmpty,
      "/api/swipe": swipeOk(),
    });
    render(<DiscoverScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Like Aanya" }));

    expect(await screen.findByRole("button", { name: "Like Kabir" })).toBeInTheDocument();
    const swipeCall = calls.find((c) => c.url === "/api/swipe");
    expect(JSON.parse(String(swipeCall?.init?.body))).toEqual({
      targetUserId: "user_001",
      action: "LIKE",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sends a PASS to the API", async () => {
    const { calls } = mockApi({
      "/api/feed": feed(),
      "/api/matches": matchesEmpty,
      "/api/swipe": swipeOk(),
    });
    render(<DiscoverScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Pass on Aanya" }));
    await screen.findByRole("button", { name: "Like Kabir" });
    const swipeCall = calls.find((c) => c.url === "/api/swipe");
    expect(JSON.parse(String(swipeCall?.init?.body))).toEqual({
      targetUserId: "user_001",
      action: "PASS",
    });
  });

  it("supports keyboard arrows as like and pass", async () => {
    const { calls } = mockApi({
      "/api/feed": feed(),
      "/api/matches": matchesEmpty,
      "/api/swipe": swipeOk(),
    });
    render(<DiscoverScreen />);
    await screen.findByRole("button", { name: "Like Aanya" });

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    await screen.findByRole("button", { name: "Like Kabir" });
    expect(JSON.parse(String(calls.find((c) => c.url === "/api/swipe")?.init?.body)).action).toBe(
      "PASS",
    );
  });

  it("shows the match screen when the server reports a mutual like, and lists the match", async () => {
    mockApi({
      "/api/feed": feed([meera, kabir]),
      "/api/matches": matchesEmpty,
      "/api/swipe": swipeOk(true, meera),
    });
    render(<DiscoverScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Like Meera" }));

    expect(await screen.findByRole("dialog", { name: /It’s a match!/ })).toBeInTheDocument();
    expect(screen.getByText(/You and Meera liked each other/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Matches/ })).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "Keep swiping" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("ignores rapid repeated clicks: one swipe request, one card", async () => {
    let resolveSwipe: (r: Response) => void = () => {};
    const pending = new Promise<Response>((resolve) => (resolveSwipe = resolve));
    const { calls } = mockApi({
      "/api/feed": feed(),
      "/api/matches": matchesEmpty,
      "/api/swipe": () => pending,
    });
    render(<DiscoverScreen />);
    const like = await screen.findByRole("button", { name: "Like Aanya" });

    fireEvent.click(like);
    fireEvent.click(like);
    fireEvent.click(like);
    resolveSwipe(await swipeOk()());

    await screen.findByRole("button", { name: "Like Kabir" });
    expect(calls.filter((c) => c.url === "/api/swipe")).toHaveLength(1);
  });

  it("keeps the card and shows an error when saving fails", async () => {
    mockApi({
      "/api/feed": feed(),
      "/api/matches": matchesEmpty,
      "/api/swipe": () =>
        jsonResponse(
          { success: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong." } },
          500,
        ),
    });
    render(<DiscoverScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Like Aanya" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn’t save your swipe/);
    expect(await screen.findByRole("button", { name: "Like Aanya" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Like Kabir" })).not.toBeInTheDocument();
  });

  it("drops a card the server says was already swiped (for example in another tab)", async () => {
    mockApi({
      "/api/feed": feed(),
      "/api/matches": matchesEmpty,
      "/api/swipe": () =>
        jsonResponse(
          { success: false, error: { code: "ALREADY_SWIPED", message: "Already swiped." } },
          409,
        ),
    });
    render(<DiscoverScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Pass on Aanya" }));
    expect(await screen.findByRole("button", { name: "Like Kabir" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an empty state when there are no profiles left", async () => {
    mockApi({ "/api/feed": feed([]), "/api/matches": matchesEmpty });
    render(<DiscoverScreen />);

    expect(
      await screen.findByRole("heading", { name: "You’re all caught up" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check again" })).toBeInTheDocument();
  });

  it("shows the empty state after the last profile is swiped", async () => {
    mockApi({ "/api/feed": feed([aanya]), "/api/matches": matchesEmpty, "/api/swipe": swipeOk() });
    render(<DiscoverScreen />);

    fireEvent.click(await screen.findByRole("button", { name: "Pass on Aanya" }));
    expect(
      await screen.findByRole("heading", { name: "You’re all caught up" }),
    ).toBeInTheDocument();
  });

  it("shows an error state with a working retry when the feed cannot load", async () => {
    let attempts = 0;
    mockApi({
      "/api/feed": () => {
        attempts += 1;
        return attempts === 1
          ? jsonResponse(
              { success: false, error: { code: "INTERNAL_ERROR", message: "Server exploded." } },
              500,
            )
          : jsonResponse({ success: true, data: [aanya], meta: { nextCursor: null } });
      },
      "/api/matches": matchesEmpty,
    });
    render(<DiscoverScreen />);

    expect(
      await screen.findByRole("heading", { name: "Couldn’t load profiles" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Like Aanya" })).toBeInTheDocument();
  });

  it("explains a network failure in plain language", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<DiscoverScreen />);
    expect(await screen.findByText(/Could not reach the server/)).toBeInTheDocument();
  });

  it("opens the Matches view with its own empty state", async () => {
    mockApi({ "/api/feed": feed(), "/api/matches": matchesEmpty });
    render(<DiscoverScreen />);
    await screen.findByRole("button", { name: "Like Aanya" });

    fireEvent.click(screen.getByRole("tab", { name: /Matches/ }));
    expect(await screen.findByRole("heading", { name: "No matches yet" })).toBeInTheDocument();
  });

  it("lists matches returned by the server", async () => {
    mockApi({
      "/api/feed": feed(),
      "/api/matches": () =>
        jsonResponse({
          success: true,
          data: [makeMatch(meera), makeMatch(kabir)],
          meta: { count: 2 },
        }),
    });
    render(<DiscoverScreen />);
    await screen.findByRole("button", { name: "Like Aanya" });

    fireEvent.click(screen.getByRole("tab", { name: /Matches/ }));
    const list = await screen.findByRole("list", { name: "Your matches" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("Meera")).toBeInTheDocument();
  });
});
