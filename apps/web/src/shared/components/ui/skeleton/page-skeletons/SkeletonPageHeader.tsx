import { Skeleton } from "../Skeleton";

export function SkeletonPageHeader() {
  return (
    <div className="flex items-center justify-between animate-pulse">
      <div>
        <Skeleton className="h-7 w-40 mb-2" />
        <Skeleton className="h-4 w-24" />
      </div>
      <Skeleton className="h-9 w-32 rounded-lg" />
    </div>
  );
}
