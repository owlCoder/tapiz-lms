import { Skeleton } from "../Skeleton";
import type { ChartSkeletonProps } from "./types";

const BAR_HEIGHTS = [60, 80, 45, 90, 70, 55, 85, 40, 75, 65];

export function SkeletonChart({ height = "h-48" }: ChartSkeletonProps) {
  return (
    <div className={`card ${height} flex items-end gap-2 px-6 pb-6 pt-4 relative animate-pulse`}>
      <Skeleton className="h-3 w-20 absolute top-4 left-5" />
      {BAR_HEIGHTS.map((barHeight, index) => (
        <div key={`${barHeight}-${index}`} className="skeleton flex-1 rounded-t" style={{ height: `${barHeight}%` }} />
      ))}
    </div>
  );
}
