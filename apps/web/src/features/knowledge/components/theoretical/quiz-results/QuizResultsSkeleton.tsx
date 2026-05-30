import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

export function QuizResultsSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-1.5">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="border border-border-hi bg-ink-300 px-4 py-3 text-center">
            <Skeleton className="mx-auto mb-1 h-8 w-12" />
            <Skeleton className="mx-auto h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="border border-border-hi bg-ink-300 p-4">
        <Skeleton className="mb-3 h-3 w-28" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}
