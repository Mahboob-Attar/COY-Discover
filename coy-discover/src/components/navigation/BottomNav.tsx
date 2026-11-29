import { Compass, House } from "lucide-react";

export type TabId = "home" | "discover";

const TABS = [
  { id: "home", label: "Home", Icon: House },
  { id: "discover", label: "Discover", Icon: Compass },
] as const;

interface BottomNavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
}

export function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Main"
      className="border-line shrink-0 border-t bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex">
        {TABS.map(({ id, label, Icon }) => {
          const selected = id === active;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={selected ? "page" : undefined}
                className={`flex w-full flex-col items-center gap-1 py-2.5 text-xs font-semibold transition-colors ${
                  selected ? "text-rose" : "text-ink-soft hover:text-ink"
                }`}
              >
                <Icon className="size-6" strokeWidth={selected ? 2.4 : 1.9} aria-hidden="true" />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
