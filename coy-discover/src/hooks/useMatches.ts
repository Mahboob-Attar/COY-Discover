"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchMatches } from "@/lib/api-client";
import type { MatchSummary } from "@/types/match";

type Status = "loading" | "ready" | "error";

export function useMatches() {
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);

  const onLoaded = useCallback((data: MatchSummary[]) => {
    setMatches(data);
    setError(null);
    setStatus("ready");
  }, []);

  const onFailed = useCallback((err: unknown) => {
    setError(err instanceof Error ? err.message : "Could not load matches.");
    setStatus("error");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchMatches(controller.signal)
      .then(onLoaded)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) onFailed(err);
      });
    return () => controller.abort();
  }, [onLoaded, onFailed]);

  /** Re-fetch from the server, which stays the source of truth. */
  const refresh = useCallback(() => fetchMatches().then(onLoaded, onFailed), [onLoaded, onFailed]);

  const retry = useCallback(() => {
    setStatus("loading");
    return refresh();
  }, [refresh]);

  /** Show a fresh match immediately; the next refresh reconciles with the server. */
  const addMatch = useCallback((match: MatchSummary) => {
    setMatches((current) =>
      current.some((m) => m.id === match.id) ? current : [match, ...current],
    );
  }, []);

  return { matches, status, error, refresh, retry, addMatch };
}
