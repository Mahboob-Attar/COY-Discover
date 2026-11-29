"use client";

import { animate, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { useCallback, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ProfileCardFace } from "@/components/profile/ProfileCardFace";
import type { SwipeOutcome } from "@/hooks/useDiscover";
import type { PublicProfile } from "@/types/profile";
import type { SwipeAction } from "@/types/swipe";

export interface SwipeCardHandle {
  swipe: (action: SwipeAction) => void;
}

interface SwipeCardProps {
  profile: PublicProfile;
  /** Only the top card is interactive; the one behind it is shown slightly smaller. */
  active: boolean;
  onSwipe: (profile: PublicProfile, action: SwipeAction) => Promise<SwipeOutcome>;
  onSettled: (profileId: string, outcome: SwipeOutcome) => void;
  ref?: Ref<SwipeCardHandle>;
}

const COMMIT_DISTANCE = 110;
const COMMIT_VELOCITY = 500;
const FLING_DISTANCE = 700;

export function SwipeCard({ profile, active, onSwipe, onSettled, ref }: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-12, 0, 12]);
  const likeOpacity = useTransform(x, [24, 130], [0, 1]);
  const passOpacity = useTransform(x, [-130, -24], [1, 0]);

  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  const commit = useCallback(
    async (action: SwipeAction) => {
      if (!active || busyRef.current) return;
      busyRef.current = true;
      setBusy(true);

      // The card flies out while the request runs, so the UI feels instant but only
      // disappears for good once the server has confirmed the swipe.
      const fling = animate(x, action === "LIKE" ? FLING_DISTANCE : -FLING_DISTANCE, {
        duration: 0.3,
        ease: [0.3, 0.7, 0.4, 1],
      });
      const [outcome] = await Promise.all([onSwipe(profile, action), fling]);

      if (outcome.status === "success" || outcome.status === "stale") {
        onSettled(profile.id, outcome);
        return;
      }

      // The save failed or was blocked: bring the card back so nothing is lost.
      await animate(x, 0, { type: "spring", stiffness: 320, damping: 28 });
      busyRef.current = false;
      setBusy(false);
    },
    [active, onSettled, onSwipe, profile, x],
  );

  useImperativeHandle(ref, () => ({ swipe: (action) => void commit(action) }), [commit]);

  function handleDragEnd(_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    const { offset, velocity } = info;
    if (offset.x > COMMIT_DISTANCE || velocity.x > COMMIT_VELOCITY) {
      void commit("LIKE");
    } else if (offset.x < -COMMIT_DISTANCE || velocity.x < -COMMIT_VELOCITY) {
      void commit("PASS");
    } else {
      void animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
    }
  }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      style={{ x, rotate, zIndex: active ? 2 : 1 }}
      animate={{ scale: active ? 1 : 0.94, y: active ? 0 : 14 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      drag={active && !busy ? "x" : false}
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      aria-hidden={active ? undefined : true}
    >
      <div className="size-full rounded-[28px] shadow-[0_18px_40px_-18px_rgb(29_21_48/0.55)]">
        <ProfileCardFace profile={profile} />
      </div>

      {active ? (
        <>
          <motion.div
            aria-hidden="true"
            style={{ opacity: likeOpacity }}
            className="border-rose font-display text-rose pointer-events-none absolute top-8 left-6 -rotate-12 rounded-xl border-[3px] bg-white/90 px-4 py-1 text-3xl font-semibold"
          >
            Like
          </motion.div>
          <motion.div
            aria-hidden="true"
            style={{ opacity: passOpacity }}
            className="border-pass font-display text-pass pointer-events-none absolute top-8 right-6 rotate-12 rounded-xl border-[3px] bg-white/90 px-4 py-1 text-3xl font-semibold"
          >
            Pass
          </motion.div>
        </>
      ) : null}
    </motion.div>
  );
}
