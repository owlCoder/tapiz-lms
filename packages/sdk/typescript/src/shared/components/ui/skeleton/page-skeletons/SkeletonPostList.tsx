import { Skeleton } from "../Skeleton";
import type { CountSkeletonProps } from "./types";

export function SkeletonPostList({ count = 3 }: CountSkeletonProps) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex flex-col animate-pulse border border-border-hi bg-ink-200">
          <div className="h-0.5 bg-primary-300/10" />
          <div className="flex items-start gap-3 p-4">
            <Skeleton className="w-9 h-9 shrink-0" />
            <div className="flex-1 flex flex-col gap-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
