import { Skeleton } from "../Skeleton";
import type { CountSkeletonProps } from "./types";

export function SkeletonMaterialList({ count = 4 }: CountSkeletonProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 animate-pulse">
        <div className="flex items-center gap-2 px-2 py-1.5 bg-ink-300 border border-border-hi">
          <Skeleton className="w-4 h-4" />
          <Skeleton className="h-3 w-32 flex-1" />
        </div>
        <div className="flex flex-col gap-1 pl-3">
          {Array.from({ length: count }).map((_, index) => (
            <div key={index} className="flex items-start gap-3 px-4 py-3 border border-border-hi bg-ink-200">
              <Skeleton className="w-8 h-8 shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
