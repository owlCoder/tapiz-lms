import { ExamDrawView } from "../../../features/knowledge";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function ExamDrawPage() {
  const { t } = useNamespace("knowledge");

  return (
    <TeachingSubjectPage title={t("tabs.examDraw")}>
      {(subject) => (
        <>
          <ScreenTitle title={t("tabs.examDraw")} />
          <ExamDrawView subjectId={subject.id} />
        </>
      )}
    </TeachingSubjectPage>
  );
}
