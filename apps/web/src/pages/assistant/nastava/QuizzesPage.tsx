import { QuizWorkspace } from "../../../features/knowledge";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function QuizzesPage() {
  const { t } = useNamespace("knowledge");

  return (
    <TeachingSubjectPage title={t("tabs.quizzes")}>
      {(subject) => <QuizWorkspace subjectId={subject.id} />}
    </TeachingSubjectPage>
  );
}
