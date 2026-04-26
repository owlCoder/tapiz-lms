import Layout from "../../layout/UILayout";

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

export // Full-page skeleton that exactly matches the layout of the loaded dashboard
function DashboardSkeleton() {
  return (
    <Layout wide>
      <div className="space-y-5 animate-pulse">
        {/* PageHeader skeleton */}
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-7 w-48 mb-2" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-4 w-4 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-lg" />
          </div>
        </div>

        {/* KPI row: exactly 4 cards with same grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 80} />)}
        </div>

        {/* Chart + Top subjects: 1/4 + 2/4 grid (lg:col-span-2 each) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* AttendanceChart placeholder – should be a card with lg:col-span-2 */}
          <div className="card lg:col-span-2">
            <Skeleton className="h-5 w-40 mb-2" />
            <div className="flex flex-wrap gap-2 mt-2 mb-4">
              <Skeleton className="h-7 w-28 rounded-lg" />
              <div className="flex gap-1">
                <Skeleton className="h-6 w-12 rounded-lg" />
                <Skeleton className="h-6 w-12 rounded-lg" />
              </div>
            </div>
            <SkeletonChart height="h-40" />
          </div>

          {/* Top subjects card – lg:col-span-2 */}
          <div className="card lg:col-span-2">
            <Skeleton className="h-5 w-48 mb-1" />
            <Skeleton className="h-3 w-32 mb-4" />
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-3 w-8" />
                    </div>
                    <Skeleton className="h-1.5 w-full rounded-full" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-3 w-8" />
                    <Skeleton className="h-3 w-8" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* At-risk + System status: 1/2 + 1/2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* AtRiskCard skeleton */}
          <div className="card">
            <div className="flex justify-between mb-1">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-5 w-32" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-48 mb-3" />
            <div className="mb-4">
              <Skeleton className="h-7 w-full sm:w-40 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="p-3 rounded-xl space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-24" />
                  <div className="flex justify-between">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-4 w-8" />
                  </div>
                  <Skeleton className="h-2 w-16" />
                </div>
              ))}
            </div>
          </div>

          {/* SystemStatusCard skeleton */}
          <div className="card space-y-4">
            <div className="flex justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-5 w-32" />
              </div>
            </div>
            <Skeleton className="h-3 w-56" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="p-3 space-y-1">
                  <div className="flex items-center gap-1">
                    <Skeleton className="h-3 w-3 rounded-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-2 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly overview + Maintenance + Update check: 2/4 + 1/4 + 1/4 */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Monthly overview card – lg:col-span-2 */}
          <div className="card lg:col-span-2">
            <Skeleton className="h-5 w-48 mb-1" />
            <Skeleton className="h-3 w-64 mb-4" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
            </div>
          </div>

          {/* MaintenancePanel skeleton – same width as actual component */}
          <div className="card p-6 flex flex-col items-center text-center">
            <Skeleton className="h-20 w-20 rounded-full mb-5" />
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-16 w-full mb-6" />
            <div className="w-full space-y-2 mb-6">
              <Skeleton className="h-3 w-24 mx-auto" />
              <div className="flex items-center gap-3">
                <Skeleton className="h-2 flex-1 rounded-full" />
                <Skeleton className="h-5 w-12" />
              </div>
            </div>
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>

          {/* UpdateCheckPage skeleton – same width as actual component */}
          <div className="card p-6 flex flex-col items-center text-center">
            <Skeleton className="h-20 w-20 rounded-full mb-5" />
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-16 w-full mb-6" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </Layout>
  );
}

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