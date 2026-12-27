import { ExamPaperWorkspace } from "../../../features/exam-paper";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function ExamPaperPage() {
  const { t } = useNamespace("subjects");
  return (
    <TeachingSubjectPage title={t("exams.tabs.assembly")}>
      {(subject) => <ExamPaperWorkspace key={subject.id} subjectId={subject.id} />}
    </TeachingSubjectPage>
  );
}
