import { GraduationCap } from "../../../../../shared/components/icons";
import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";

interface EmptyStateProps {
  message: string;
}

export function ExamDrawLoadingState() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function ExamDrawEmptyState({ message }: EmptyStateProps) {
  return (
    <div className="border border-dashed border-border-hi py-12 text-center">
      <GraduationCap size={28} className="mx-auto mb-2 text-txt-4" />
      <p className="text-sm text-txt-3">{message}</p>
    </div>
  );
}
