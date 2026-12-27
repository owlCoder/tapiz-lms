import { useMemo, useState } from "react";
import { Button, History, Progress, StatusBadge } from "@tapizlabs/ui";
import type { AttendanceMatrix } from "../../../../shared/models/AttendanceStats";
import type { Session } from "../../../../shared/models/Session";
import type { Subject } from "../../../../shared/models/Subject";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildAttendanceProgressSeries, summarizeAttendanceProgress } from "../../utils/studentProgressSeries";
import { StudentRateTrendChart } from "../student-progress/StudentRateTrendChart";
import { AttendanceDotGrid } from "./AttendanceDotGrid";

interface SubjectAttendanceCardProps {
  subject: Subject;
  matrixRow: AttendanceMatrix["rows"][number];
  sessions: Session[];
}

/** One subject in a student's record: the share attended, session by session, and its course over time. */
export function SubjectAttendanceCard({ subject, matrixRow, sessions }: SubjectAttendanceCardProps) {
  const { t } = useNamespace("analytics");
  const [charted, setCharted] = useState(false);
  const { present, total, rate } = summarizeAttendanceProgress(matrixRow, sessions);
  const absences = sessions.length - matrixRow.totalCount;
  const atRisk = absences > subject.absenceThreshold;

  const sessionsByType = useMemo(() => {
    const grouped: Record<string, { sessionId: number; sessionNumber: number; wasPresent: boolean }[]> = {};
    for (const session of [...sessions].sort((a, b) => a.sessionNumber - b.sessionNumber)) {
      (grouped[session.sessionType] ??= []).push({ sessionId: session.id, sessionNumber: session.sessionNumber, wasPresent: Boolean(matrixRow.sessions[session.id]) });
    }
    return grouped;
  }, [matrixRow, sessions]);

  return (
    <section className="space-y-2.5 px-4 py-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="text-sm font-semibold wrap-break-word text-txt-1">{subject.name}</h3>
          <p className="text-xs text-txt-3">
            {subject.academicYear} · {t("subjectAttendance.attended", { present, total })} · {t("subjectAttendance.threshold", { count: subject.absenceThreshold })}
          </p>
        </div>
        <StatusBadge
          variant={atRisk ? "danger" : "success"}
          label={atRisk ? t("subjectAttendance.atRisk", { absences, threshold: subject.absenceThreshold }) : t("subjectAttendance.inNorm", { absences })}
        />
        <span className={`font-mono text-xl font-bold tabular-nums ${atRisk ? "text-warn" : "text-txt-1"}`}>{rate}%</span>
      </div>
      <Progress value={rate} tone={atRisk ? "danger" : "accent"} />
      <AttendanceDotGrid sessionsByType={sessionsByType} />
      {total > 1 && (
        <>
          <Button variant="ghost" size="sm" icon={<History size={14} />} aria-expanded={charted} onClick={() => setCharted((value) => !value)}>
            {t("studentProgress.rateTrend.title")}
          </Button>
          {charted && <div className="h-56"><StudentRateTrendChart points={buildAttendanceProgressSeries(matrixRow, sessions)} /></div>}
        </>
      )}
    </section>
  );
}
