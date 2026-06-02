// Container that wires useStudentProgress to the presentational dashboard.
// Keeps the page composition-only; presentational dashboard stays prop-driven.
import { useStudentProgress } from "../../hooks/useStudentProgress";
import { StudentProgressDashboard } from "./StudentProgressDashboard";

interface Props {
  studentId: number | null;
  subjectId: number | null;
  subjectName?: string;
}

export function StudentProgressSection({ studentId, subjectId, subjectName }: Props) {
  const { series, summary, isLoading } = useStudentProgress(studentId, subjectId);

  return (
    <StudentProgressDashboard
      series={series}
      summary={summary}
      loading={isLoading}
      subjectName={subjectName}
    />
  );
}
