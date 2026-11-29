"use client";

import { useEffect, useRef } from "react";
import type { SwipeOutcome } from "@/hooks/useDiscover";
import type { PublicProfile } from "@/types/profile";
import type { SwipeAction } from "@/types/swipe";
import { ActionButtons } from "./ActionButtons";
import { SwipeCard, type SwipeCardHandle } from "./SwipeCard";

interface SwipeDeckProps {
  profiles: PublicProfile[];
  submitting: boolean;
  /** Turned off while a dialog is open so keyboard shortcuts cannot swipe behind it. */
  enabled: boolean;
  onSwipe: (profile: PublicProfile, action: SwipeAction) => Promise<SwipeOutcome>;
  onSettled: (profileId: string, outcome: SwipeOutcome) => void;
}

export function SwipeDeck({ profiles, submitting, enabled, onSwipe, onSettled }: SwipeDeckProps) {
  const topCard = useRef<SwipeCardHandle>(null);
  const [top, next] = profiles;

  // Arrow keys mirror the buttons for desktop users.
  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight") topCard.current?.swipe("LIKE");
      if (event.key === "ArrowLeft") topCard.current?.swipe("PASS");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);

  if (!top) return null;

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="relative min-h-0 flex-1">
        {/* Render the next card first so the active one is painted on top of it. */}
        {next ? (
          <SwipeCard
            key={next.id}
            profile={next}
            active={false}
            onSwipe={onSwipe}
            onSettled={onSettled}
          />
        ) : null}
        <SwipeCard
          key={top.id}
          ref={topCard}
          profile={top}
          active
          onSwipe={onSwipe}
          onSettled={onSettled}
        />
      </div>

      <div className="shrink-0 pb-1">
        <ActionButtons
          name={top.name}
          disabled={submitting || !enabled}
          onPass={() => topCard.current?.swipe("PASS")}
          onLike={() => topCard.current?.swipe("LIKE")}
        />
        <p aria-live="polite" className="text-ink-soft mt-3 h-4 text-center text-xs">
          {submitting ? "Saving…" : "Drag the card or use the buttons"}
        </p>
      </div>
    </div>
  );
}
