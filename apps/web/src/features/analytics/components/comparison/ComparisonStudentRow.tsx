import { UserInitialsAvatar } from "../../../../shared/components/layout/avatar/UserInitialsAvatar";
import type { AttendanceMatrixRow } from "../../../../shared/models/AttendanceStats";

interface Props {
  row: AttendanceMatrixRow;
  delay: number;
}

export function ComparisonStudentRow({ row, delay }: Props) {
  return (
    <div
      className="flex min-h-18 items-center gap-3 rounded-xl border border-border/50 bg-ink-300/30 px-4 py-3 transition-colors hover:border-primary-300/28 hover:bg-(--tapiz-selected-soft) [animation:var(--animate-slide-in-right)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <UserInitialsAvatar firstName={row.firstName} lastName={row.lastName} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-txt-1">{row.firstName} {row.lastName}</p>
        <span className="text-xs text-primary-300">
          {row.smer} {row.indexNumber}/{row.enrollmentYear}
        </span>
      </div>
      <span className="shrink-0 text-xs tabular-nums text-txt-4">{row.totalCount} pris.</span>
    </div>
  );
}
