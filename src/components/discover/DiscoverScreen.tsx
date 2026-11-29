"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, WifiOff, X } from "lucide-react";
import { useCallback, useState } from "react";
import { PrimaryButton, SecondaryButton, StateMessage } from "@/components/common/StateMessage";
import { MatchesList } from "@/components/matches/MatchesList";
import { useDiscover } from "@/hooks/useDiscover";
import { useMatches } from "@/hooks/useMatches";
import type { MatchSummary } from "@/types/match";
import { DiscoverSkeleton } from "./DiscoverSkeleton";
import { MatchModal } from "./MatchModal";
import { SwipeDeck } from "./SwipeDeck";
import { ViewToggle, type DiscoverView } from "./ViewToggle";

export function DiscoverScreen() {
  const [view, setView] = useState<DiscoverView>("swipe");
  const [celebratedMatch, setCelebratedMatch] = useState<MatchSummary | null>(null);

  const {
    matches,
    status: matchesStatus,
    error: matchesError,
    refresh,
    retry: retryMatches,
    addMatch,
  } = useMatches();

  const handleMatch = useCallback(
    (match: MatchSummary) => {
      addMatch(match);
      setCelebratedMatch(match);
    },
    [addMatch],
  );

  const discover = useDiscover({ onMatch: handleMatch });

  const showView = useCallback(
    (next: DiscoverView) => {
      setView(next);
      // The server is the source of truth, so re-read matches whenever the list is opened.
      if (next === "matches") void refresh();
    },
    [refresh],
  );

  const closeMatch = useCallback(() => setCelebratedMatch(null), []);
  const openMatches = useCallback(() => {
    setCelebratedMatch(null);
    showView("matches");
  }, [showView]);

  const waitingForMore = discover.queue.length === 0 && discover.hasMore;

  return (
    <div className="relative flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between px-5 pt-5 pb-3">
        <h1 className="font-display text-[28px] font-semibold tracking-tight">Discover</h1>
        <ViewToggle view={view} matchCount={matches.length} onChange={showView} />
      </header>

      <div className="relative min-h-0 flex-1 px-4 pb-3">
        {view === "swipe" ? (
          <>
            {discover.status === "loading" || waitingForMore ? <DiscoverSkeleton /> : null}

            {discover.status === "error" ? (
              <StateMessage
                icon={WifiOff}
                tone="error"
                title="Couldn’t load profiles"
                description={discover.error ?? "Something went wrong."}
              >
                <PrimaryButton onClick={() => void discover.retry()}>Try again</PrimaryButton>
              </StateMessage>
            ) : null}

            {discover.status === "ready" && discover.queue.length === 0 && !discover.hasMore ? (
              <StateMessage
                icon={Sparkles}
                title="You’re all caught up"
                description="You’ve seen everyone for now. Check back later, or look at who you’ve matched with."
              >
                <PrimaryButton onClick={() => showView("matches")}>See matches</PrimaryButton>
                <SecondaryButton onClick={() => void discover.retry()}>Check again</SecondaryButton>
              </StateMessage>
            ) : null}

            {discover.status === "ready" && discover.queue.length > 0 ? (
              <SwipeDeck
                profiles={discover.queue}
                submitting={discover.submitting}
                enabled={celebratedMatch === null}
                onSwipe={discover.swipe}
                onSettled={discover.settle}
              />
            ) : null}
          </>
        ) : (
          <div className="h-full overflow-y-auto">
            <MatchesList
              matches={matches}
              status={matchesStatus}
              error={matchesError}
              onRetry={() => void retryMatches()}
              onStartSwiping={() => showView("swipe")}
            />
          </div>
        )}

        <AnimatePresence>
          {discover.actionError ? (
            <motion.div
              role="alert"
              className="bg-ink absolute inset-x-6 top-2 z-10 flex items-start gap-3 rounded-2xl px-4 py-3 text-sm text-white shadow-xl"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
            >
              <p className="flex-1">{discover.actionError}</p>
              <button
                type="button"
                onClick={discover.dismissActionError}
                aria-label="Dismiss message"
                className="rounded-full p-0.5 text-white/80 hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <MatchModal match={celebratedMatch} onKeepSwiping={closeMatch} onViewMatches={openMatches} />
    </div>
  );
}
