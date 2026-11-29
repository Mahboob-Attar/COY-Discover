"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, fetchFeed, postSwipe } from "@/lib/api-client";
import type { MatchSummary } from "@/types/match";
import type { FeedPage, PublicProfile } from "@/types/profile";
import type { SwipeAction, SwipeResult } from "@/types/swipe";

type Status = "loading" | "ready" | "error";

/**
 * What happened when a swipe was submitted.
 *  success - the server stored it (and may have created a match)
 *  stale   - the server says this profile is already handled or gone; drop the card
 *  failed  - network or server problem; keep the card so the user can retry
 *  busy    - another swipe is still in flight
 */
export type SwipeOutcome =
  | { status: "success"; result: SwipeResult }
  | { status: "stale" }
  | { status: "failed"; message: string }
  | { status: "busy" };

const PAGE_SIZE = 20;
const REFILL_THRESHOLD = 4;

export function useDiscover({ onMatch }: { onMatch: (match: MatchSummary) => void }) {
  const [queue, setQueue] = useState<PublicProfile[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const inFlight = useRef(false);
  const loadingMore = useRef(false);
  // Ids already shown or swiped this session, so a refill can never resurface them.
  const handled = useRef(new Set<string>());

  const onFirstPage = useCallback((page: FeedPage) => {
    handled.current.clear();
    setQueue(page.profiles);
    setNextCursor(page.nextCursor);
    setError(null);
    setStatus("ready");
  }, []);

  const onFirstPageFailed = useCallback((err: unknown) => {
    setError(err instanceof Error ? err.message : "Could not load profiles.");
    setStatus("error");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchFeed({ limit: PAGE_SIZE, signal: controller.signal })
      .then(onFirstPage)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) onFirstPageFailed(err);
      });
    return () => controller.abort();
  }, [onFirstPage, onFirstPageFailed]);

  // Top up the queue before the user reaches the end, so the deck never stalls.
  useEffect(() => {
    if (status !== "ready" || !nextCursor || queue.length > REFILL_THRESHOLD) return;
    if (loadingMore.current) return;
    loadingMore.current = true;
    fetchFeed({ limit: PAGE_SIZE, cursor: nextCursor })
      .then((page) => {
        setQueue((current) => {
          const known = new Set(current.map((p) => p.id));
          const fresh = page.profiles.filter((p) => !known.has(p.id) && !handled.current.has(p.id));
          return [...current, ...fresh];
        });
        setNextCursor(page.nextCursor);
      })
      .catch(() => {
        // Not fatal: the cards already in the queue still work. A later swipe retries.
      })
      .finally(() => {
        loadingMore.current = false;
      });
  }, [status, nextCursor, queue.length]);

  const swipe = useCallback(
    async (profile: PublicProfile, action: SwipeAction): Promise<SwipeOutcome> => {
      if (inFlight.current) return { status: "busy" };
      inFlight.current = true;
      setSubmitting(true);
      setActionError(null);
      try {
        const result = await postSwipe(profile.id, action);
        return { status: "success", result };
      } catch (err) {
        if (
          err instanceof ApiClientError &&
          (err.code === "ALREADY_SWIPED" || err.code === "USER_NOT_FOUND")
        ) {
          return { status: "stale" };
        }
        const message =
          err instanceof ApiClientError && err.code !== "INTERNAL_ERROR"
            ? err.message
            : "Couldn’t save your swipe. Please try again.";
        setActionError(message);
        return { status: "failed", message };
      } finally {
        inFlight.current = false;
        setSubmitting(false);
      }
    },
    [],
  );

  /** Remove a processed card and, if the swipe made a match, announce it. */
  const settle = useCallback(
    (profileId: string, outcome: SwipeOutcome) => {
      handled.current.add(profileId);
      setQueue((current) => current.filter((p) => p.id !== profileId));
      if (outcome.status === "success" && outcome.result.isMatch && outcome.result.match) {
        onMatch(outcome.result.match);
      }
    },
    [onMatch],
  );

  const retry = useCallback(() => {
    setStatus("loading");
    return fetchFeed({ limit: PAGE_SIZE }).then(onFirstPage, onFirstPageFailed);
  }, [onFirstPage, onFirstPageFailed]);

  const dismissActionError = useCallback(() => setActionError(null), []);

  return {
    queue,
    hasMore: nextCursor !== null,
    status,
    error,
    submitting,
    actionError,
    swipe,
    settle,
    retry,
    dismissActionError,
  };
}
