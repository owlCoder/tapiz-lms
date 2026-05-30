import { Skeleton } from "../Skeleton";
import type { CountSkeletonProps } from "./types";

export function SkeletonKnowledgeList({ count = 4 }: CountSkeletonProps) {
  return (
    <div className="flex flex-col gap-2 animate-pulse">
      <div className="flex items-center justify-between mb-1">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-7 w-24" />
      </div>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="px-4 py-3 border border-border-hi bg-ink-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-3 w-64" />
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Skeleton className="h-6 w-6" />
              <Skeleton className="h-6 w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
