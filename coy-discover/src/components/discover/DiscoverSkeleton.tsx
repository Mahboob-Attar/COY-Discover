export function DiscoverSkeleton() {
  return (
    <div role="status" aria-label="Loading profiles" className="flex h-full flex-col gap-4">
      <div className="to-line/70 min-h-0 flex-1 animate-pulse rounded-[28px] bg-gradient-to-b from-white" />
      <div className="flex shrink-0 justify-center gap-7 pb-5">
        <div className="size-16 animate-pulse rounded-full bg-white" />
        <div className="size-[72px] animate-pulse rounded-full bg-white" />
      </div>
    </div>
  );
}
