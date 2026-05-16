// components/skeletons/ModalSkeletons.tsx
import { Skeleton } from "./Skeleton";

export function AttendanceModalSkeleton() {
  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Summary chips */}
      <div className="flex gap-2 px-5 pt-3 pb-0 shrink-0">
        <Skeleton className="h-7 w-24 rounded-lg" />
        <Skeleton className="h-7 w-24 rounded-lg" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-5 pt-3 pb-0 shrink-0">
        <Skeleton className="h-8 w-20 rounded-lg" />
        <Skeleton className="h-8 w-24 rounded-lg" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>

      {/* Search bar skeleton */}
      <div className="px-5 pt-3 pb-0 shrink-0">
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>

      {/* Student list skeleton */}
      <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="border border-gray-100 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-start">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="flex gap-3 text-xs text-gray-400">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
