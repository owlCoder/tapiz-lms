import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

export function QuizQuestionStatsSkeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      {[0, 1, 2, 4].map((index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  );
}
