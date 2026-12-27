import { FlashcardSetWorkspace } from "../../../features/flashcards";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function FlashcardSetsPage() {
  const { t } = useNamespace(["flashcards", "knowledge"]);

  return (
    <TeachingSubjectPage title={t("knowledge:tabs.flashcards")}>
      {(subject) => <FlashcardSetWorkspace subjectId={subject.id} />}
    </TeachingSubjectPage>
  );
}
