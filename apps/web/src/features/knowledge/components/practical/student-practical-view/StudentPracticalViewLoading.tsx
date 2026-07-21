import { Skeleton } from "@tapizlabs/ui";

export function StudentPracticalViewLoading() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-2xl border border-border/60 bg-ink-200 px-4 py-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-3 w-64" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );
}
