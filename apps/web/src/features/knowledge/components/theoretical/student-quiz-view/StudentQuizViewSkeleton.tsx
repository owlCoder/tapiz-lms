import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

export function StudentQuizViewSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {[0, 1].map((index) => (
        <div key={index} className="border border-border-hi bg-ink-300 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );
}
