import { REQUEST_TIMEOUT_MS } from "./constants";
import type { ApiResponse } from "@/types/api";
import type { MatchSummary } from "@/types/match";
import type { FeedPage } from "@/types/profile";
import type { SwipeAction, SwipeResult } from "@/types/swipe";

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

async function request<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // Also respect a caller-supplied signal (used to cancel on unmount).
  const outer = init.signal;
  const forwardAbort = () => controller.abort();
  outer?.addEventListener("abort", forwardAbort);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
    let body: ApiResponse<T> | null = null;
    try {
      body = (await response.json()) as ApiResponse<T>;
    } catch {
      // Non-JSON error page (proxy, crash). Handled below.
    }

    if (!body) {
      throw new ApiClientError(
        "BAD_RESPONSE",
        "The server sent an unexpected response.",
        response.status,
      );
    }
    if (!body.success) {
      throw new ApiClientError(body.error.code, body.error.message, response.status);
    }
    return { data: body.data, meta: body.meta };
  } catch (error) {
    if (error instanceof ApiClientError) throw error;
    if (outer?.aborted) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError("TIMEOUT", "The request took too long. Please try again.");
    }
    throw new ApiClientError("NETWORK", "Could not reach the server. Check your connection.");
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", forwardAbort);
  }
}

export async function fetchFeed(
  options: { cursor?: string | null; limit?: number; signal?: AbortSignal } = {},
): Promise<FeedPage> {
  const params = new URLSearchParams();
  if (options.limit) params.set("limit", String(options.limit));
  if (options.cursor) params.set("cursor", options.cursor);
  const query = params.toString();
  const { data, meta } = await request<FeedPage["profiles"]>(
    `/api/feed${query ? `?${query}` : ""}`,
    {
      signal: options.signal,
    },
  );
  const nextCursor = typeof meta?.nextCursor === "string" ? meta.nextCursor : null;
  return { profiles: data, nextCursor };
}

export async function postSwipe(targetUserId: string, action: SwipeAction): Promise<SwipeResult> {
  const { data } = await request<SwipeResult>("/api/swipe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetUserId, action }),
  });
  return data;
}

export async function fetchMatches(signal?: AbortSignal): Promise<MatchSummary[]> {
  const { data } = await request<MatchSummary[]>("/api/matches", { signal });
  return data;
}
