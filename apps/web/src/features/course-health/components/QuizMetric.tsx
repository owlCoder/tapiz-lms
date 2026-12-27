import { Progress } from "@tapizlabs/ui";
import type { CourseHealthSignalStatus } from "@tapizlabs/sdk/course-health";
import { SignalBadge } from "./SignalBadge";

interface QuizMetricProps {
  label: string;
  detail: string;
  percent: number | null;
  status: CourseHealthSignalStatus;
}

/** One measure of a quiz: what was counted, how much of it, and whether that is a problem. */
export function QuizMetric({ label, detail, percent, status }: QuizMetricProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-txt-2">{label}</p>
          <p className="text-xs text-txt-3">{detail}</p>
        </div>
        <SignalBadge status={status} />
      </div>
      {percent !== null && <Progress value={percent} tone={status === "warning" ? "warning" : "accent"} />}
    </div>
  );
}
