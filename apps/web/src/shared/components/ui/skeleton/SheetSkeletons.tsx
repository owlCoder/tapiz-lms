export function SkeletonSheetTabs() {
  return (
    <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit animate-pulse mb-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="px-4 py-1.5 rounded-lg w-24 h-8 bg-gray-200" />
      ))}
    </div>
  );
}

export function SkeletonSheetContent() {
  return (
    <div className="rounded-xl border border-primary-100 bg-white shadow-sm overflow-hidden animate-pulse">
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
  );
}
