"use client";

import { useState } from "react";

const FALLBACK_GRADIENTS = [
  "from-rose to-[#7a5af8]",
  "from-[#f2a541] to-rose",
  "from-[#2f7f79] to-[#3a5a98]",
  "from-[#7a5af8] to-[#e8456b]",
];

function gradientFor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length] ?? FALLBACK_GRADIENTS[0]!;
}

interface ProfilePhotoProps {
  src: string;
  name: string;
  className?: string;
}

/** Shows the profile image, and a gradient with the person's initial if it cannot load. */
export function ProfilePhoto({ src, name, className = "" }: ProfilePhotoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${name}, photo unavailable`}
        className={`flex items-center justify-center bg-gradient-to-br ${gradientFor(name)} ${className}`}
      >
        <span className="font-display text-6xl text-white/90">{name.charAt(0).toUpperCase()}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- local SVG portraits; next/image adds nothing here
    <img
      src={src}
      alt={`Photo of ${name}`}
      draggable={false}
      onError={() => setFailed(true)}
      className={`object-cover select-none ${className}`}
    />
  );
}
