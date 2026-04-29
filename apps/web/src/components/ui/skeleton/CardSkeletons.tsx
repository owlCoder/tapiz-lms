import { Skeleton } from "./Skeleton";

export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div className={`card ${className}`}>
      <Skeleton className="h-4 w-2/5 mb-3" />
      <Skeleton className="h-3 w-3/4 mb-2" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function SkeletonSubjectCard() {
  return (
    <div className="card animate-pulse">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1">
          <Skeleton className="h-5 w-14 rounded" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-7 w-7 rounded-lg" />
          <Skeleton className="h-7 w-7 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonKpiCard({ delay = 0 }: { delay?: number }) {
  return (
    <div className="card text-center py-5 animate-pulse" style={{ animationDelay: `${delay}ms` }}>
      <Skeleton className="h-9 w-16 mx-auto mb-1 rounded-lg" />
      <Skeleton className="h-3 w-20 mx-auto mb-2" />
      <Skeleton className="h-2.5 w-24 mx-auto" />
    </div>
  );
}

export function SkeletonBanner() {
  return (
    <div
      className="rounded-2xl p-5 shadow-sm overflow-hidden animate-pulse"
      style={{ background: "linear-gradient(135deg, var(--color-primary-800) 0%, var(--color-primary-600) 100%)" }}
    >
      <Skeleton className="h-3 w-24 mb-2 opacity-40" />
      <Skeleton className="h-6 w-48 mb-3 opacity-40" />
      <div className="flex gap-4">
        <Skeleton className="h-4 w-28 opacity-40" />
        <Skeleton className="h-4 w-24 opacity-40" />
        <Skeleton className="h-4 w-20 opacity-40" />
      </div>
    </div>
  );
}
