import React from "react";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";

export const SkeletonQuizList = React.memo(function SkeletonQuizList() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-28" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-3 w-72" />
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
});
