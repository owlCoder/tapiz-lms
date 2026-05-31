import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

export function QuestionBankListSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-28" />
      </div>
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center justify-between border border-border-hi bg-ink-300 px-4 py-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex gap-1.5">
            <Skeleton className="h-6 w-6" />
            <Skeleton className="h-6 w-6" />
          </div>
        </div>
      ))}
    </div>
  );
}
