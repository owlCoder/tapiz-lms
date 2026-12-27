import { useAttendanceMatrix, useSessions } from "../../../attendance";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Session } from "../../../../shared/models/Session";
import type { Subject } from "../../../../shared/models/Subject";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SubjectAttendanceCard } from "./SubjectAttendanceCard";

/** Loads one subject's attendance and shows the student's part of it. */
export function SubjectDataFetcher({ subject, studentId }: { subject: Subject; studentId: number }) {
  const { t } = useNamespace("analytics");
  const matrix = useAttendanceMatrix(subject.id);
  const { data: sessions = [] } = useSessions(subject.id);
  // By id: index numbers repeat across majors and years.
  const matrixRow = matrix.data?.rows.find((row) => row.studentId === studentId);

  if (matrixRow) {
    return <SubjectAttendanceCard subject={subject} matrixRow={matrixRow} sessions={sessions as Session[]} />;
  }

  return (
    <section className="space-y-1 px-4 py-3">
      <h3 className="text-sm font-semibold text-txt-1">{subject.name}</h3>
      {matrix.isLoading ? <PageLoadingState size="compact" /> : <p className="text-xs text-txt-3">{t("subjectAttendance.noData")}</p>}
    </section>
  );
}
