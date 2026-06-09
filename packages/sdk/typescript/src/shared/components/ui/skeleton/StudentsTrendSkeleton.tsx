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
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-4 sticky top-6">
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
              <div key={i} className="rounded-xl border border-primary-100 bg-white shadow-sm p-4 space-y-3">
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
  );
}
