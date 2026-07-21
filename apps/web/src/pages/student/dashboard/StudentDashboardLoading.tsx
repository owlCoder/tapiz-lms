import { Skeleton, SkeletonKpiCard } from "@tapizlabs/ui";

export function StudentDashboardLoading() {
  return (
    <div className="overflow-hidden rounded-xl border border-border-hi bg-ink-200 shadow-sm animate-fade-in-up">
      <div className="grid md:grid-cols-3">
        <div className="flex items-center gap-4 border-b border-border bg-ink-300/40 p-5 md:border-b-0 md:border-r">
          <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="w-full space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        {[0, 1].map((i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
      </div>
      <div className="grid border-t border-border lg:grid-cols-[210px_minmax(0,1fr)]">
        <div className="flex gap-2 overflow-hidden border-b border-border bg-ink-300/35 p-3 lg:flex-col lg:border-b-0 lg:border-r">
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11 min-w-32 lg:w-full" />)}
        </div>
        <div className="space-y-3 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}
