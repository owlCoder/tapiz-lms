import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { SubjectPoints } from "../hooks/useSubjectPoints";
import { isUnderCondition, type SubjectAttendance } from "../models/attendanceStanding";

export interface SubjectRowProps {
  subject: { id: number; name: string; academicYear: string };
  /** Null while it loads or when it cannot be loaded. */
  attendance: SubjectAttendance | null;
  points: SubjectPoints;
}

const number = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(2));

/** One subject: attendance with its condition, and the points so far. */
export function SubjectRow({ subject, attendance, points }: SubjectRowProps) {
  const { t } = useNamespace("dashboard");
  const bad = attendance && (isUnderCondition(attendance.standing) || attendance.standing === "atLimit");

  return (
    <li className="border-t border-(--tapiz-card-border)">
      <Link to={`/dashboard?subjectId=${subject.id}`} className="flex flex-col gap-2 px-4 py-3 hover:bg-(--tapiz-bg-soft)" title={t("studentHome.subjects.open", { subject: subject.name })}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-txt-1">{subject.name}</span>
            {subject.academicYear && <span className="text-xs tabular-nums text-txt-3">{subject.academicYear}</span>}
          </span>
          <span className="font-mono text-lg font-semibold tabular-nums">{attendance?.pct == null ? "–" : `${attendance.pct}%`}</span>
        </span>
        <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-ink-300">
          <span className="block h-full rounded-full bg-txt-1 transition-[width] duration-300" style={{ width: `${attendance?.pct ?? 0}%` }} />
        </span>
        {attendance && (
          <span className={`text-xs first-letter:uppercase ${bad ? "font-semibold text-signal-400" : "text-txt-3"}`}>
            {[
              attendance.total > 0 && t("studentHome.subjects.attended", { attended: attendance.attended, total: attendance.total }),
              t(`studentHome.subjects.standing.${attendance.standing}`, { pct: attendance.minPct }),
            ].filter(Boolean).join(" · ")}
          </span>
        )}
        <span className="flex items-center justify-between gap-2 text-xs text-txt-1">
          <span className="font-semibold tabular-nums">
            {points.sum
              ? t("studentHome.subjects.points", { earned: number(points.sum.earned), max: number(points.sum.max) })
              : t(points.hasSheet ? "studentHome.subjects.seePoints" : "studentHome.subjects.noPoints")}
          </span>
          <ArrowRight size={14} className="shrink-0 text-txt-3" />
        </span>
      </Link>
    </li>
  );
}
