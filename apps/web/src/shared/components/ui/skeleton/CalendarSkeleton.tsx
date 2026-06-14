export function SkeletonCalendarPage() {
  return (
    <div className="rounded-xl border border-primary-100 bg-ink-100 shadow-sm p-6 animate-pulse">
      {/* View toggle / month navigation placeholder */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-2">
          <div className="w-10 h-9 bg-ink-200 rounded-lg" />
          <div className="w-10 h-9 bg-ink-200 rounded-lg" />
          <div className="h-9 bg-ink-200 rounded-lg w-32" />
        </div>
        <div className="flex gap-2">
          <div className="w-20 h-9 bg-ink-200 rounded-lg" />
        </div>
      </div>

      {/* Calendar header (days of week) */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["PON", "UTO", "SRE", "ČET", "PET", "SUB", "NED"].map((i) => (
          <div key={i} className="h-10 bg-ink-100 rounded-lg flex items-center justify-center">
            <div className="h-3 w-8 bg-ink-200 rounded" />
          </div>
        ))}
      </div>

      {/* Calendar grid (5 rows of weeks) */}
      <div className="grid grid-cols-7 grid-rows-5 gap-1">
        {Array.from({ length: 35 }).map((_, i) => (
          <div key={i} className="aspect-square p-1 border border-border rounded-lg bg-ink-100">
            <div className="h-5 w-5 bg-ink-200 rounded-full mb-1" />
            <div className="space-y-1">
              <div className="h-2 bg-ink-200 rounded w-3/4" />
              <div className="h-2 bg-ink-200 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>

      {/* Optional: legend or extra controls */}
      <div className="flex justify-between mt-4 pt-2">
        <div className="flex gap-3">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-ink-200" />
            <div className="h-2 bg-ink-200 rounded w-16" />
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-ink-200" />
            <div className="h-2 bg-ink-200 rounded w-16" />
          </div>
        </div>
        <div className="h-3 bg-ink-200 rounded w-24" />
      </div>
    </div>
  );
}
