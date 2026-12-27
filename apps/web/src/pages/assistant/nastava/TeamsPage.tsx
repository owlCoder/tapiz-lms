import { useNamespace } from "../../../i18n/useNamespace";
import { AssistantTeamsPanel } from "../../../features/teams";
import { TeachingSubjectPage } from "../../../features/subjects";

export default function TeamsPage() {
  const { t } = useNamespace("subjects");
  return (
    <TeachingSubjectPage title={t("teamsPage.title")}>
      {(subject) => <AssistantTeamsPanel subjectId={subject.id} subjectName={subject.name} />}
    </TeachingSubjectPage>
  );
}
