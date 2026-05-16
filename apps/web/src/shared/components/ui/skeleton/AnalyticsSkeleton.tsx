export function SkeletonAnalyticsPage() {
  return (
    <div className="space-y-5 animate-pulse">
      {/* KPI cards row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-primary-100 bg-white shadow-sm p-4 space-y-2">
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
        <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-5 space-y-4">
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
        <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-5 space-y-3">
          <div className="h-4 bg-gray-200 rounded w-48" />
          <div className="flex items-end gap-2 h-40">
            {[65, 45, 80, 30, 70, 55, 90, 40, 75, 60].map((h, i) => (
              <div key={i} className="flex-1 bg-gray-200 rounded-t" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>

        {/* Performers skeleton (top students table) */}
        <div className="rounded-xl border border-primary-100 bg-white shadow-sm overflow-hidden">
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
  );
}
