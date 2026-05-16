// Skeleton layout for the form responses panel while data loads.
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";

export function ResponsesLoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map(i => (
        <div key={i} className="card space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
          {[0, 1, 2].map(j => (
            <div key={j} className="space-y-1.5">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-8 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
