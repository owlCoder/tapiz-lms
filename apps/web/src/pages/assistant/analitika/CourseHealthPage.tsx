import { CourseHealthView } from "../../../features/course-health";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function CourseHealthPage() {
  const { t } = useNamespace(["analytics", "dashboard"]);
  return (
    <TeachingSubjectPage title={t("courseHealthUi.title")}>
      {(subject) => <CourseHealthView subjectId={subject.id} />}
    </TeachingSubjectPage>
  );
}
