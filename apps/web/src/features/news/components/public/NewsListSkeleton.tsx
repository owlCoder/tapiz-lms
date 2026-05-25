interface NewsListSkeletonProps {
  count?: number;
}

export function NewsListSkeleton({ count = 6 }: NewsListSkeletonProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="animate-pulse border border-border bg-ink-200">
          <div className="h-46 border-b border-border bg-ink-300" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-40 bg-ink-300" />
            <div className="h-6 w-[90%] bg-ink-300" />
            <div className="h-4 w-[75%] bg-ink-300" />
          </div>
        </div>
      ))}
    </div>
  );
}
