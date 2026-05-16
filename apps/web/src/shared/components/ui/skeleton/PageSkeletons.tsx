// components/skeletons/PageSkeletons.tsx
import { Skeleton } from "./Skeleton";

export function SkeletonPostList({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col animate-pulse" style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-200)" }}>
          <div style={{ height: 2, background: "rgba(94,231,255,0.1)" }} />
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

export function SkeletonMaterialList({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 animate-pulse">
        <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <Skeleton className="w-4 h-4" />
          <Skeleton className="h-3 w-32 flex-1" />
        </div>
        <div className="flex flex-col gap-1 pl-3">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 px-4 py-3" style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-200)" }}>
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
        <div key={i} className="skeleton flex-1 rounded-t" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

export function SkeletonKnowledgeList({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-2 animate-pulse">
      <div className="flex items-center justify-between mb-1">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-7 w-24" />
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-4 py-3" style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}>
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
