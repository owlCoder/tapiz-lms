import { AssistantMaterialsPanel } from "../../../features/materials/components";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function MaterialsPage() {
  const { t } = useNamespace("subjects");

  return (
    <TeachingSubjectPage title={t("materialsPage.title")}>
      {(subject) => <AssistantMaterialsPanel subjectId={subject.id} subjectName={subject.name} />}
    </TeachingSubjectPage>
  );
}
