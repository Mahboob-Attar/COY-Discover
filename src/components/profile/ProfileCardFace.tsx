import { MapPin } from "lucide-react";
import { ProfilePhoto } from "@/components/common/ProfilePhoto";
import type { PublicProfile } from "@/types/profile";

/** The visual content of a profile card. It has no behaviour, so it is easy to test and reuse. */
export function ProfileCardFace({ profile }: { profile: PublicProfile }) {
  return (
    <article
      aria-label={`${profile.name}, ${profile.age}`}
      className="relative size-full overflow-hidden rounded-[28px] bg-white"
    >
      <ProfilePhoto
        src={profile.photo}
        name={profile.name}
        className="absolute inset-0 size-full"
      />
      <div className="from-ink via-ink/75 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent px-5 pt-24 pb-5 text-white">
        <h2 className="font-display text-[32px] leading-none font-semibold">
          {profile.name}
          <span className="ml-2 text-[26px] font-normal text-white/80">{profile.age}</span>
        </h2>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-white/85">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{profile.location}</span>
        </p>
        <p className="mt-3 line-clamp-3 text-[15px] leading-snug text-white/95">{profile.bio}</p>
        {profile.interests.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Interests">
            {profile.interests.map((interest) => (
              <li
                key={interest}
                className="rounded-full bg-white/18 px-3 py-1 text-xs font-medium backdrop-blur-sm"
              >
                {interest}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
