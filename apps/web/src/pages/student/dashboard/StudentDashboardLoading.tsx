import { SkeletonKpiCard } from "../../../shared/components/ui/skeleton/CardSkeletons";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";

export function StudentDashboardLoading() {
  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="flex gap-2 border border-border bg-ink-200 px-4 py-2.5">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-7 w-28" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col items-center gap-6 border border-border bg-ink-200 px-6 py-8 sm:flex-row">
          <Skeleton className="h-28 w-28 shrink-0 rounded-full" />
          <div className="w-full flex-1 space-y-2">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-2 w-1/2" />
          </div>
        </div>
        <div className="flex items-center justify-center border border-border bg-ink-200 p-5">
          <Skeleton className="h-36 w-36 rounded-full" />
        </div>
      </div>
    </div>
  );
}
