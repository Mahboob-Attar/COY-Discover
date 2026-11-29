"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useEffect, useRef } from "react";
import { PrimaryButton, SecondaryButton } from "@/components/common/StateMessage";
import { ProfilePhoto } from "@/components/common/ProfilePhoto";
import { DEMO_USER_PHOTO } from "@/lib/constants";
import type { MatchSummary } from "@/types/match";

interface MatchModalProps {
  match: MatchSummary | null;
  onKeepSwiping: () => void;
  onViewMatches: () => void;
}

const FLOATING_HEARTS = [
  { left: "12%", delay: 0.35, size: 18 },
  { left: "28%", delay: 0.55, size: 26 },
  { left: "46%", delay: 0.4, size: 20 },
  { left: "64%", delay: 0.65, size: 28 },
  { left: "80%", delay: 0.45, size: 18 },
  { left: "90%", delay: 0.7, size: 24 },
];

export function MatchModal({ match, onKeepSwiping, onViewMatches }: MatchModalProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!match) return;
    primaryRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onKeepSwiping();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [match, onKeepSwiping]);

  return (
    <AnimatePresence>
      {match ? (
        <motion.div
          key={match.id}
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-title"
          className="bg-ink/90 absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-8 text-center backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {FLOATING_HEARTS.map((heart) => (
            <motion.span
              key={heart.left}
              aria-hidden="true"
              className="text-rose pointer-events-none absolute bottom-0"
              style={{ left: heart.left }}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: -520, opacity: [0, 0.9, 0] }}
              transition={{ duration: 2.4, delay: heart.delay, ease: "easeOut" }}
            >
              <Heart style={{ width: heart.size, height: heart.size }} className="fill-current" />
            </motion.span>
          ))}

          <motion.h2
            id="match-title"
            className="font-display text-5xl leading-tight font-semibold text-white"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
          >
            It’s a match!
          </motion.h2>
          <p className="mt-3 text-base text-white/80">
            You and {match.profile.name} liked each other.
          </p>

          <div className="relative mt-10 flex items-center justify-center">
            <motion.div
              className="size-36 overflow-hidden rounded-full border-4 border-white shadow-xl"
              initial={{ x: -90, rotate: -14, opacity: 0 }}
              animate={{ x: 14, rotate: -6, opacity: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 18, delay: 0.2 }}
            >
              <ProfilePhoto src={DEMO_USER_PHOTO} name="You" className="size-full" />
            </motion.div>
            <motion.div
              className="bg-rose z-10 -mx-3 flex size-12 items-center justify-center rounded-full text-white shadow-lg"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.5 }}
            >
              <Heart className="size-6 fill-white" aria-hidden="true" />
            </motion.div>
            <motion.div
              className="size-36 overflow-hidden rounded-full border-4 border-white shadow-xl"
              initial={{ x: 90, rotate: 14, opacity: 0 }}
              animate={{ x: -14, rotate: 6, opacity: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 18, delay: 0.2 }}
            >
              <ProfilePhoto
                src={match.profile.photo}
                name={match.profile.name}
                className="size-full"
              />
            </motion.div>
          </div>

          <div className="mt-12 flex w-full max-w-xs flex-col gap-3">
            <PrimaryButton ref={primaryRef} onClick={onKeepSwiping}>
              Keep swiping
            </PrimaryButton>
            <SecondaryButton onClick={onViewMatches}>See your matches</SecondaryButton>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
