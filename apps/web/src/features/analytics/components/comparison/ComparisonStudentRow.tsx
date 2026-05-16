import { UserInitialsAvatar } from "../../../../shared/components/layout/avatar/UserInitialsAvatar";
import type { AttendanceMatrixRow } from "../../../../shared/models/AttendanceStats";

interface Props {
  row: AttendanceMatrixRow;
  delay: number;
}

export function ComparisonStudentRow({ row, delay }: Props) {
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-gray-50 transition-all"
      style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${delay}ms` }}
    >
      <UserInitialsAvatar firstName={row.firstName} lastName={row.lastName} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-800">{row.firstName} {row.lastName}</p>
        <span className="text-xs font-mono text-primary-700">
          {row.smer} {row.indexNumber}/{row.enrollmentYear}
        </span>
      </div>
      <span className="text-xs text-gray-400 shrink-0 tabular-nums">{row.totalCount} pris.</span>
    </div>
  );
}
