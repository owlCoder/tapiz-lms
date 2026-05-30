import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

export function PracticalActivityListSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-32" />
      </div>
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-4 py-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-3 w-72" />
            </div>
            <div className="shrink-0 flex gap-1.5">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
