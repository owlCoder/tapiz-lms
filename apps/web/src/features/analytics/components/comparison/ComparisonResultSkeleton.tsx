export function ComparisonResultSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card text-center py-5 animate-pulse space-y-2">
            <div className="h-8 bg-gray-200 rounded w-12 mx-auto" />
            <div className="h-3 bg-gray-100 rounded w-20 mx-auto" />
            <div className="h-2.5 bg-gray-100 rounded w-24 mx-auto" />
          </div>
        ))}
      </div>
      <div className="card space-y-3">
        <div className="h-9 bg-gray-100 rounded-xl animate-pulse" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 p-2.5 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 bg-gray-200 rounded w-36" />
              <div className="h-2.5 bg-gray-100 rounded w-20" />
            </div>
            <div className="h-3 bg-gray-100 rounded w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}
