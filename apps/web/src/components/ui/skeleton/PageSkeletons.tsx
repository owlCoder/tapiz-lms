// components/skeletons/PageSkeletons.tsx
import { Skeleton } from "./Skeleton";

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

export function SkeletonChart({ height = "h-48" }: { height?: string }) {
  return (
    <div className={`card ${height} flex items-end gap-2 px-6 pb-6 pt-4 relative animate-pulse`}>
      <Skeleton className="h-3 w-20 absolute top-4 left-5" />
      {[60, 80, 45, 90, 70, 55, 85, 40, 75, 65].map((h, i) => (
        <div key={i} className="skeleton flex-1 rounded-t bg-gray-200" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

export function SkeletonVersionList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between px-4 py-3 rounded-xl bg-gray-50">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-7 w-14 rounded-lg" />
            <Skeleton className="h-7 w-14 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
