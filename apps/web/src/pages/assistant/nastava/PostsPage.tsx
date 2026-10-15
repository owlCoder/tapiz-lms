import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantPostList } from "../../../features/posts/components";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { Button, EmptyState, Plus, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function PostsPage() {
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
      <PlanGate feature="posts" header={{ icon: <Icon.Clipboard size={20} />, title: t("postsPage.title"), subtitle: t("postsPage.subtitle") }}>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <PageLoadingState />
        ) : (
          <PageHeader
            title={t("postsPage.title")}
            subtitle={t("postsPage.subtitle")}
            icon={<Icon.Clipboard size={20} />}
            action={(
              <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
                {t("posts.new")}
              </Button>
            )}
            aside={subjects.length > 0 ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} /> : null}
          />
        )}

        {!isLoading && subjects.length === 0 ? (
          <Surface padding="none" className="overflow-hidden">
            <EmptyState glyph="messages" icon={<Icon.Clipboard size={24} />} message={t("postsPage.noSubjects")} />
          </Surface>
        ) : null}

        {!isLoading && selected && (
          <AssistantPostList subjectId={selected.id} createOpen={createOpen} onCreateOpenChange={setCreateOpen} />
        )}
      </div>
      </PlanGate>
  );
}
