// Desktop table row for a single student attendance record.
import { Row } from "../../../../shared/types/StatsRow";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export function StudentStatsRowDesktop({
  student,
  index,
  totalSessions,
  animationDelay,
}: {
  student: Row;
  index: number;
  totalSessions: number;
  animationDelay: number;
}) {
  const ok = student.status === "Ispunio";
  const warn = student.status === "Rizik";

  const ratioColor = ok
    ? "var(--color-primary-300)"
    : warn
    ? "var(--color-signal-400)"
    : "var(--color-warn)";

  const rowBg = index % 2 === 0
    ? "bg-ink-100"
    : "bg-ink-100/60";

  return (
    <tr
      className={`${rowBg} hover:bg-ink-100/80 transition-all duration-150`}
      style={{
        animation: "var(--animate-slide-in-right)",
        animationDelay: `${animationDelay}ms`,
      }}
    >
      <td className="px-4 py-3 text-txt-3 text-xs">
        {index + 1}
      </td>

      <td className="px-4 py-3 font-medium text-txt-1">
        {student.lastName} {student.firstName}
      </td>

      <td className="px-4 py-3 text-txt-2 text-xs">
        <span className="px-1.5 py-0.5 bg-(--tapiz-bg-surface-muted) text-txt-2 rounded text-xs font-semibold">
          {student.smer} {student.indexNumber}/{student.enrollmentYear}
        </span>
      </td>

      <td className="px-4 py-3">
        <span className="text-xs text-txt-2">
          {student.count}/{totalSessions}
        </span>
      </td>

      <td
        className="px-4 py-3 text-xs font-semibold"
        style={{ color: ratioColor }}
      >
        {student.ratio}%
      </td>

      <td className="px-4 py-3">
        <StatusBadge status={student.status} />
      </td>
    </tr>
  );
}
