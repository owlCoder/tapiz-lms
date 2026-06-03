import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";

function ActivityDaySkeleton({ rows }: { rows: number }) {
  return (
    <div>
      <Skeleton className="mb-3 h-3 w-28" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-start gap-3 py-1.5">
            <Skeleton className="mt-1.5 h-2 w-2 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-[72%] max-w-md" />
            </div>
            <Skeleton className="mt-0.5 h-3 w-10 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityTimelineSkeleton() {
  return (
    <div className="space-y-5">
      <ActivityDaySkeleton rows={4} />
      <ActivityDaySkeleton rows={3} />
    </div>
  );
}
