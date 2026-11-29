import { Heart, X } from "lucide-react";

interface ActionButtonsProps {
  name: string;
  disabled: boolean;
  onPass: () => void;
  onLike: () => void;
}

export function ActionButtons({ name, disabled, onPass, onLike }: ActionButtonsProps) {
  return (
    <div className="flex items-center justify-center gap-7">
      <button
        type="button"
        onClick={onPass}
        disabled={disabled}
        aria-label={`Pass on ${name}`}
        className="border-line text-pass enabled:hover:border-pass flex size-16 items-center justify-center rounded-full border bg-white shadow-[0_8px_20px_-8px_rgb(29_21_48/0.35)] transition active:scale-90 disabled:opacity-50"
      >
        <X className="size-8" strokeWidth={2.5} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onLike}
        disabled={disabled}
        aria-label={`Like ${name}`}
        className="bg-rose enabled:hover:bg-rose-deep flex size-[72px] items-center justify-center rounded-full text-white shadow-[0_12px_26px_-8px_rgb(232_69_107/0.7)] transition active:scale-90 disabled:opacity-50"
      >
        <Heart className="size-9 fill-white" aria-hidden="true" />
      </button>
    </div>
  );
}
