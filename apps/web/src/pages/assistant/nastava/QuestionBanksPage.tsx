import { QuestionBankWorkspace } from "../../../features/knowledge";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function QuestionBanksPage() {
  const { t } = useNamespace(["knowledge", "flashcards"]);

  return (
    <TeachingSubjectPage title={t("tabs.banks")}>
      {(subject) => <QuestionBankWorkspace subjectId={subject.id} />}
    </TeachingSubjectPage>
  );
}
