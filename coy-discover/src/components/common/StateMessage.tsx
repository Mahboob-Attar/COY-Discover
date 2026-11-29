import type { LucideIcon } from "lucide-react";

interface StateMessageProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: React.ReactNode;
  tone?: "neutral" | "error";
}

/** Shared layout for empty, error and informational states. */
export function StateMessage({
  icon: Icon,
  title,
  description,
  children,
  tone = "neutral",
}: StateMessageProps) {
  const badge = tone === "error" ? "bg-red-50 text-red-600" : "bg-blush text-rose-deep";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex h-full flex-col items-center justify-center px-8 text-center"
    >
      <div className={`mb-5 flex size-16 items-center justify-center rounded-full ${badge}`}>
        <Icon className="size-7" aria-hidden="true" />
      </div>
      <h2 className="font-display text-ink text-2xl font-semibold">{title}</h2>
      <p className="text-ink-soft mt-2 max-w-xs text-[15px] leading-relaxed">{description}</p>
      {children ? <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div> : null}
    </div>
  );
}

export function PrimaryButton({ className = "", ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`bg-rose hover:bg-rose-deep rounded-full px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition-colors active:scale-[0.98] disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export function SecondaryButton({ className = "", ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`border-line text-ink hover:bg-paper rounded-full border bg-white px-6 py-3 text-[15px] font-semibold transition-colors active:scale-[0.98] disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
