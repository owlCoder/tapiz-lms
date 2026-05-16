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
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-7 w-7" />
          <Skeleton className="h-7 w-7" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonKpiCard({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="card animate-pulse"
      style={{
        animationDelay: `${delay}ms`,
        minHeight: 142,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        padding: "16px 18px",
        borderLeft: "3px solid var(--color-border-hi)",
      }}
    >
      <Skeleton className="h-2 w-24 mb-1" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-2 w-20 mt-1" />
    </div>
  );
}

export function SkeletonBanner() {
  return (
    <div
      className="animate-pulse p-5 overflow-hidden"
      style={{
        background: "var(--color-ink-300)",
        border: "1px solid var(--color-border)",
        borderTop: "2px solid var(--color-border-hi)",
      }}
    >
      <Skeleton className="h-3 w-24 mb-2" />
      <Skeleton className="h-6 w-48 mb-3" />
      <div className="flex gap-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  );
}
