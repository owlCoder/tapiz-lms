import { ScoreSheetWorkspaceContainer } from "../../../features/scoresheet";
import { TeachingSubjectPage } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";

export default function ScoreSheetsPage() {
  const { t } = useNamespace("scoresheet");

  return (
    <div className="score-sheets-page">
      <TeachingSubjectPage title={t("page.title")}>
        {(subject) => (
          <>
            <h1 className="sr-only">{t("page.title")}</h1>
            <ScoreSheetWorkspaceContainer subjectId={subject.id} />
          </>
        )}
      </TeachingSubjectPage>
    </div>
  );
}
