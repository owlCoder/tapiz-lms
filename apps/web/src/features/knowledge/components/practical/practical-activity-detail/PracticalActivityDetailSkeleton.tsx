import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

export function PracticalActivityDetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-3 w-64" />
      </div>

      <div className="space-y-1">
        {[0, 1].map((index) => (
          <div
            key={index}
            className="border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-2"
          >
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-4 py-3"
          >
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
