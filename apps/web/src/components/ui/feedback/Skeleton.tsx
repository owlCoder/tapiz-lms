import Layout from "../../layout/UILayout";

// Collection of skeleton placeholder shapes used during data loading.
interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = "" }) => {
  return (
    <div
      className={`animate-pulse bg-gray-100 rounded-md ${className}`}
    />
  );
};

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

export function SkeletonAnalyticsPage() {
  return (
    <div className="space-y-5 animate-pulse">
      {/* KPI cards row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-primary-50 bg-white shadow-sm p-4 space-y-2">
            <div className="h-3 bg-gray-200 rounded w-24" />
            <div className="h-7 bg-gray-200 rounded w-16" />
            <div className="h-2 bg-gray-200 rounded w-32" />
          </div>
        ))}
      </div>

      {/* Type filter bar skeleton */}
      <div className="flex gap-2">
        <div className="h-8 bg-gray-200 rounded-full w-20" />
        <div className="h-8 bg-gray-200 rounded-full w-24" />
        <div className="h-8 bg-gray-200 rounded-full w-28" />
      </div>

      {/* Inner tabs skeleton (overview, compare, performers) */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {[1, 2, 3].map((i) => (
          <div key={i} className="px-4 py-1.5 rounded-lg w-24 h-8 bg-gray-200" />
        ))}
      </div>

      {/* Content area depending on activeTab – we show a generic skeleton that looks like Overview + Compare + Performers combined */}
      <div className="space-y-5">
        {/* Overview content skeleton */}
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5 space-y-4">
          <div className="h-4 bg-gray-200 rounded w-40" />
          <div className="grid md:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-2 bg-gray-200 rounded w-20" />
                <div className="h-8 bg-gray-200 rounded w-full" />
              </div>
            ))}
          </div>
          <div className="h-40 bg-gray-100 rounded-lg mt-4" />
        </div>

        {/* Compare skeleton (bar chart) */}
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5 space-y-3">
          <div className="h-4 bg-gray-200 rounded w-48" />
          <div className="flex items-end gap-2 h-40">
            {[65, 45, 80, 30, 70, 55, 90, 40, 75, 60].map((h, i) => (
              <div key={i} className="flex-1 bg-gray-200 rounded-t" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>

        {/* Performers skeleton (top students table) */}
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="h-4 bg-gray-200 rounded w-32" />
          </div>
          <div className="divide-y divide-gray-100">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-3 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-gray-200" />
                  <div className="space-y-1">
                    <div className="h-3 bg-gray-200 rounded w-32" />
                    <div className="h-2 bg-gray-200 rounded w-24" />
                  </div>
                </div>
                <div className="h-6 w-12 bg-gray-200 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SkeletonCalendarPage() {
  return (
    <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-6 animate-pulse">
      {/* View toggle / month navigation placeholder */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-2">
          <div className="w-10 h-9 bg-gray-200 rounded-lg" />
          <div className="w-10 h-9 bg-gray-200 rounded-lg" />
          <div className="h-9 bg-gray-200 rounded-lg w-32" />
        </div>
        <div className="flex gap-2">
          <div className="w-20 h-9 bg-gray-200 rounded-lg" />
          <div className="w-20 h-9 bg-gray-200 rounded-lg" />
        </div>
      </div>

      {/* Calendar header (days of week) */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["PON", "UTO", "SRE", "ČET", "PET", "SUB", "NED"].map((i) => (
          <div key={i} className="h-10 bg-gray-100 rounded-lg flex items-center justify-center">
            <div className="h-3 w-8 bg-gray-200 rounded" />
          </div>
        ))}
      </div>

      {/* Calendar grid (5 rows of weeks) */}
      <div className="grid grid-cols-7 grid-rows-5 gap-1">
        {Array.from({ length: 35 }).map((_, i) => (
          <div key={i} className="aspect-square p-1 border border-gray-100 rounded-lg bg-gray-50">
            <div className="h-5 w-5 bg-gray-200 rounded-full mb-1" />
            <div className="space-y-1">
              <div className="h-2 bg-gray-200 rounded w-3/4" />
              <div className="h-2 bg-gray-200 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>

      {/* Optional: legend or extra controls */}
      <div className="flex justify-between mt-4 pt-2">
        <div className="flex gap-3">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-gray-200" />
            <div className="h-2 bg-gray-200 rounded w-16" />
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-gray-200" />
            <div className="h-2 bg-gray-200 rounded w-16" />
          </div>
        </div>
        <div className="h-3 bg-gray-200 rounded w-24" />
      </div>
    </div>
  )
}

export function SkeletonSheetTabs() {
  return (
    <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit animate-pulse mb-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="px-4 py-1.5 rounded-lg w-24 h-8 bg-gray-200" />
      ))}
    </div>
  )
}

export function SkeletonSheetContent() {
  return (
    <div className="rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden animate-pulse">
      {/* Column headers */}
      <div className="flex border-b border-gray-100 bg-gray-50">
        <div className="w-12 h-10 border-r border-gray-100 bg-gray-100" /> {/* Row index column */}
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex-1 h-10 border-r border-gray-100 flex items-center px-3">
            <div className="h-3 bg-gray-200 rounded w-20" />
          </div>
        ))}
        <div className="w-16 h-10 flex items-center justify-center">
          <div className="w-5 h-5 bg-gray-200 rounded" />
        </div>
      </div>
      {/* Table rows */}
      <div className="divide-y divide-gray-100">
        {[1, 2, 3, 4, 5, 6, 7].map((rowIdx) => (
          <div key={rowIdx} className="flex border-b border-gray-100">
            <div className="w-12 py-2 px-2 border-r border-gray-100 bg-gray-50">
              <div className="h-3 bg-gray-200 rounded w-6 mx-auto" />
            </div>
            {[1, 2, 3, 4, 5].map((colIdx) => (
              <div key={colIdx} className="flex-1 py-2 px-3 border-r border-gray-100">
                <div className="h-4 bg-gray-200 rounded w-12" />
              </div>
            ))}
            <div className="w-16 py-2 px-2 flex justify-center">
              <div className="w-6 h-6 bg-gray-200 rounded" />
            </div>
          </div>
        ))}
      </div>
      {/* Footer / pagination skeleton if any */}
      <div className="p-3 border-t border-gray-100 flex justify-between">
        <div className="h-7 bg-gray-200 rounded w-24" />
        <div className="h-3 bg-gray-200 rounded w-32" />
        <div className="h-7 bg-gray-200 rounded w-24" />
      </div>
    </div>
  )
}

export function SkeletonStudentsTrendPage() {
  return (
    <div className="space-y-5 animate-pulse">
      {/* Page header skeleton */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gray-200" />
        <div className="space-y-2">
          <div className="h-5 bg-gray-200 rounded w-48" />
          <div className="h-3 bg-gray-200 rounded w-64" />
        </div>
      </div>

      {/* Two column layout skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column: student selector skeleton */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-4 sticky top-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-200" />
                <div className="space-y-1">
                  <div className="h-4 bg-gray-200 rounded w-20" />
                  <div className="h-3 bg-gray-200 rounded w-32" />
                </div>
              </div>
            </div>
            <div className="h-3 bg-gray-200 rounded w-48 mb-4" />

            {/* Filter input skeletons */}
            <div className="space-y-3 mb-4">
              <div className="h-9 bg-gray-200 rounded w-full" />
              <div className="flex gap-2">
                <div className="h-9 bg-gray-200 rounded flex-1" />
                <div className="h-9 bg-gray-200 rounded flex-1" />
              </div>
              <div className="h-9 bg-gray-200 rounded w-full" />
            </div>

            {/* Student list skeleton (3 items) */}
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-gray-200" />
                  <div className="flex-1 space-y-1">
                    <div className="h-3 bg-gray-200 rounded w-24" />
                    <div className="h-2 bg-gray-200 rounded w-16" />
                  </div>
                </div>
              ))}
              {/* Pagination skeleton */}
              <div className="flex justify-between items-center mt-3 pt-2">
                <div className="h-7 bg-gray-200 rounded w-20" />
                <div className="h-3 bg-gray-200 rounded w-12" />
                <div className="h-7 bg-gray-200 rounded w-20" />
              </div>
            </div>

            {/* Selected student card skeleton */}
            <div className="mt-4 p-3 rounded-xl bg-gray-50 border border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-1">
                  <div className="h-3 bg-gray-200 rounded w-32" />
                  <div className="h-2 bg-gray-200 rounded w-24" />
                  <div className="h-2 bg-gray-200 rounded w-40" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1">
                <div className="h-2 bg-gray-200 rounded w-16" />
              </div>
            </div>
          </div>
        </div>

        {/* Right column: subject cards skeleton (2 columns grid) */}
        <div className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl border border-primary-50 bg-white shadow-sm p-4 space-y-3">
                {/* Card header */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gray-200" />
                  <div className="flex-1 space-y-1">
                    <div className="h-4 bg-gray-200 rounded w-32" />
                    <div className="h-3 bg-gray-200 rounded w-24" />
                  </div>
                </div>
                {/* Chart placeholder */}
                <div className="h-40 bg-gray-100 rounded-lg" />
                {/* Footer stats */}
                <div className="flex justify-between">
                  <div className="h-3 bg-gray-200 rounded w-20" />
                  <div className="h-3 bg-gray-200 rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SkeletonSubjectComparationPage() {
  return (
    <div className="space-y-2.5">
      {/* Row 1: two subject summary card skeletons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-xl border border-primary-50 bg-white shadow-sm p-4 animate-pulse">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-gray-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="h-3 bg-gray-200 rounded" />
                  <div className="h-3 bg-gray-200 rounded" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Direct comparison skeleton (full width) */}
      <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-4 animate-pulse">
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-40" />
            <div className="h-3 bg-gray-200 rounded w-full" />
            <div className="h-3 bg-gray-200 rounded w-5/6" />
          </div>
        </div>
      </div>

      {/* Row 3: Distribution + Trend charts skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-xl border border-primary-50 bg-white shadow-sm p-5 animate-pulse">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gray-200" />
              <div className="space-y-1">
                <div className="h-4 bg-gray-200 rounded w-32" />
                <div className="h-3 bg-gray-200 rounded w-48" />
              </div>
            </div>
            <div className="h-48 bg-gray-100 rounded-lg" />
          </div>
        ))}
      </div>

      {/* Row 4: At-risk students skeletons (two columns) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-xl border border-primary-50 bg-white shadow-sm p-4 animate-pulse">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-md bg-gray-200" />
              <div className="space-y-1">
                <div className="h-4 bg-gray-200 rounded w-32" />
                <div className="h-3 bg-gray-200 rounded w-40" />
              </div>
            </div>
            <div className="space-y-2">
              {[1, 2, 3].map((j) => (
                <div key={j} className="flex items-center justify-between">
                  <div className="h-3 bg-gray-200 rounded w-24" />
                  <div className="h-3 bg-gray-200 rounded w-12" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}