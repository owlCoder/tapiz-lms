import { useNamespace } from "../../../i18n/useNamespace";
import { AssistantSyllabusPanel } from "../../../features/syllabus";
import { TeachingSubjectPage } from "../../../features/subjects";

export default function SyllabusPage() {
  const { t } = useNamespace("subjects");
  return (
    <TeachingSubjectPage title={t("syllabusPage.title")}>
      {(subject) => <AssistantSyllabusPanel subjectId={subject.id} subjectName={subject.name} />}
    </TeachingSubjectPage>
  );
}
