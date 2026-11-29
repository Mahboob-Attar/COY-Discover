import { HeartHandshake, MapPin, WifiOff } from "lucide-react";
import { ProfilePhoto } from "@/components/common/ProfilePhoto";
import { PrimaryButton, StateMessage } from "@/components/common/StateMessage";
import type { MatchSummary } from "@/types/match";

interface MatchesListProps {
  matches: MatchSummary[];
  status: "loading" | "ready" | "error";
  error: string | null;
  onRetry: () => void;
  onStartSwiping: () => void;
}

function formatMatchDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function MatchesList({ matches, status, error, onRetry, onStartSwiping }: MatchesListProps) {
  if (status === "loading" && matches.length === 0) {
    return (
      <div role="status" aria-label="Loading matches" className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-white" />
        ))}
      </div>
    );
  }

  if (status === "error" && matches.length === 0) {
    return (
      <StateMessage
        icon={WifiOff}
        tone="error"
        title="Couldn’t load your matches"
        description={error ?? "Something went wrong."}
      >
        <PrimaryButton onClick={onRetry}>Try again</PrimaryButton>
      </StateMessage>
    );
  }

  if (matches.length === 0) {
    return (
      <StateMessage
        icon={HeartHandshake}
        title="No matches yet"
        description="When someone you like has liked you back, they’ll show up here. Until then, nobody knows."
      >
        <PrimaryButton onClick={onStartSwiping}>Start swiping</PrimaryButton>
      </StateMessage>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 pb-4" aria-label="Your matches">
      {matches.map(({ id, profile, createdAt }) => (
        <li
          key={id}
          className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-white shadow-[0_12px_28px_-16px_rgb(29_21_48/0.5)]"
        >
          <ProfilePhoto
            src={profile.photo}
            name={profile.name}
            className="absolute inset-0 size-full"
          />
          <div className="from-ink/90 via-ink/55 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent px-3.5 pt-14 pb-3 text-white">
            <p className="font-display text-xl leading-tight font-semibold">
              {profile.name}
              <span className="ml-1.5 text-base font-normal text-white/80">{profile.age}</span>
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-white/85">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{profile.location}</span>
            </p>
            <p className="mt-1.5 text-[11px] text-white/65">Matched {formatMatchDate(createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
