import { Skeleton } from "../feedback/Skeleton";

export function SkeletonRows() {
  return (
    <div className="space-y-2 py-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center justify-between py-2">
          <div className="flex items-center gap-2 flex-1">
            <Skeleton className="h-5 w-10 rounded-full shrink-0" />
            <Skeleton className="h-3 w-12 shrink-0" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-7 w-14 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}