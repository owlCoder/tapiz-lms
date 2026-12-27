import { CoursePreviewPanel } from "../../../features/course-preview";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function CoursePreviewPage() {
  const { t } = useNamespace("coursePreview");
  return (
    <TeachingSubjectPage title={t("page.title")}>
      {(subject) => <CoursePreviewPanel subjectId={subject.id} subjectName={subject.name} />}
    </TeachingSubjectPage>
  );
}
