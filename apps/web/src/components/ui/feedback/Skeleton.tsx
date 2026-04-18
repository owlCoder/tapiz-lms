// Collection of skeleton placeholder shapes used during data loading.
interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={`skeleton animate-pulse bg-gray-200 rounded ${className}`}
    />
  );
}

export function SkeletonCard({ className = "" }: SkeletonProps) {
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

export function SkeletonTableRow({ cols = 4 }: { cols?: number }) {
  const widths = ["w-24", "w-40", "w-32", "w-20", "w-16"];
  return (
    <tr className="border-b border-gray-50">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className={`h-4 ${widths[i % widths.length]}`} />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonTable({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {Array.from({ length: cols }).map((_, i) => (
                <th key={i} className="px-4 py-3">
                  <Skeleton className="h-3 w-16" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, i) => (
              <SkeletonTableRow key={i} cols={cols} />
            ))}
          </tbody>
        </table>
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

export function SkeletonBanner() {
  return (
    <div className="rounded-2xl p-5 shadow-sm overflow-hidden animate-pulse" style={{ background: "linear-gradient(135deg, var(--color-primary-800) 0%, var(--color-primary-600) 100%)" }}>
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

export function SkeletonChart({ height = "h-48" }: { height?: string }) {
  return (
    <div className={`card ${height} flex items-end gap-2 px-6 pb-6 pt-4 relative animate-pulse`}>
      <Skeleton className="h-3 w-20 absolute top-4 left-5" />
      {[60, 80, 45, 90, 70, 55, 85, 40, 75, 65].map((h, i) => (
        <div
          key={i}
          className="skeleton flex-1 rounded-t bg-gray-200"
          style={{ height: `${h}%` }}
        />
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
