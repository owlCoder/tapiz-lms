import { useState } from "react";
import { Book, EmptyState, Surface, Table } from "@tapizlabs/ui";
import { ScoreSheetWorkspaceContainer } from "../../../features/scoresheet";
import { useMySubjects } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";
import { ThemedPageHeader as PageHeader } from "../../../shared/components/ui/ThemedPageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

export default function ScoreSheetsPage() {
  const { t } = useNamespace("scoresheet");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const { data: subjects = [], isLoading: subjectsLoading } = useMySubjects();
  const initialSubjectLoading = subjectsLoading || (subjectId === null && subjects.length > 0);

  return (
    <div className="score-sheets-page space-y-5">
      <PageHeader
        icon={<Table size={18} />}
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        aside={(
          <SubjectSelector
            value={subjectId}
            onChange={setSubjectId}
            role="assistant"
            className="w-full"
            showLoadingState={false}
          />
        )}
      />

      {initialSubjectLoading ? (
        <PageLoadingState />
      ) : subjectId === null ? (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState glyph="knowledge" icon={<Book size={24} />} title={t("page.selectSubject")} description={t("page.info")} />
        </Surface>
      ) : (
        <ScoreSheetWorkspaceContainer subjectId={subjectId} />
      )}
    </div>
  );
}
