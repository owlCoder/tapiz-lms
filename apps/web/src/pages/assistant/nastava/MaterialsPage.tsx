import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantMaterialList, DownloadArchiveButton } from "../../../features/materials/components";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { Button, EmptyState, Plus, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function MaterialsPage() {
  const { t } = useTranslation("subjects");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const resolvedId = selectedId ?? defaultId;
  const selected = subjects.find(s => s.id === resolvedId) ?? null;

  return (
      <PlanGate feature="materials" header={{ icon: <Icon.Layers size={20} />, title: t("materialsPage.title"), subtitle: t("materialsPage.subtitle") }}>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <PageLoadingState />
        ) : (
          <PageHeader
            title={t("materialsPage.title")}
            subtitle={t("materialsPage.subtitle")}
            icon={<Icon.Layers size={20} />}
            actions={(
              <>
                <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
                  {t("materials.new")}
                </Button>
                {selected ? <DownloadArchiveButton subjectId={selected.id} /> : null}
              </>
            )}
            aside={subjects.length > 0 ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} /> : null}
          />
        )}

        {!isLoading && subjects.length === 0 ? (
          <Surface padding="none" className="overflow-hidden">
            <EmptyState glyph="materials" icon={<Icon.Layers size={24} />} message={t("materialsPage.noSubjects")} />
          </Surface>
        ) : null}

        {!isLoading && selected && (
          <AssistantMaterialList subjectId={selected.id} createOpen={createOpen} onCreateOpenChange={setCreateOpen} />
        )}
      </div>
      </PlanGate>
  );
}
