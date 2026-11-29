export type DiscoverView = "swipe" | "matches";

interface ViewToggleProps {
  view: DiscoverView;
  matchCount: number;
  onChange: (view: DiscoverView) => void;
}

export function ViewToggle({ view, matchCount, onChange }: ViewToggleProps) {
  const options: { id: DiscoverView; label: string }[] = [
    { id: "swipe", label: "Swipe" },
    { id: "matches", label: "Matches" },
  ];

  return (
    <div
      role="tablist"
      aria-label="Discover views"
      className="ring-line flex rounded-full bg-white p-1 shadow-sm ring-1"
    >
      {options.map((option) => {
        const selected = option.id === view;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.id)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              selected ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
            }`}
          >
            {option.label}
            {option.id === "matches" && matchCount > 0 ? (
              <span
                aria-label={`${matchCount} matches`}
                className={`min-w-5 rounded-full px-1.5 text-xs leading-5 ${selected ? "bg-rose text-white" : "bg-blush text-rose-deep"}`}
              >
                {matchCount}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
