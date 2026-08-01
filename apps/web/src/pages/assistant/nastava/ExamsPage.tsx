import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, Plus, Surface } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import * as Icon from "@tapizlabs/ui";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantExamsPanel } from "../../../features/exams";
import { useMySubjects } from "../../../features/subjects";

export default function ExamsPage() {
  const { t } = useTranslation("subjects");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const resolvedId = selectedId ?? defaultId;

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      {isLoading ? (
        <PageLoadingState />
      ) : (
        <PageHeader
          title={t("examsPage.title")}
          subtitle={t("examsPage.subtitle")}
          icon={<Icon.Calendar size={20} />}
          action={(
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
              {t("exams.newTerm")}
            </Button>
          )}
          aside={subjects.length > 0 ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} /> : null}
        />
      )}

      {!isLoading && subjects.length === 0 ? (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState glyph="schedule" icon={<Icon.Calendar size={24} />} message={t("examsPage.noSubjects")} />
        </Surface>
      ) : null}

      {!isLoading && resolvedId && (
        <AssistantExamsPanel
          subjectId={resolvedId}
          subjectName={subjects.find((s) => s.id === resolvedId)?.name ?? ""}
          createOpen={createOpen}
          onCreateOpenChange={setCreateOpen}
        />
      )}
    </div>
  );
}
