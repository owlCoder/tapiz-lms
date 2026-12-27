import { CourseDesignWorkspace } from "../../../features/course-design";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function CourseDesignPage() {
  const { t } = useNamespace("courseDesign");
  return (
    <TeachingSubjectPage title={t("page.title")}>
      {(subject) => <CourseDesignWorkspace subjectId={subject.id} subjectName={subject.name} />}
    </TeachingSubjectPage>
  );
}
