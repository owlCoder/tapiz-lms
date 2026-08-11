import { useMemo, useState } from "react";
import { Book, EmptyState, Eye, Surface } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../../shared/components/ui/ThemedPageHeader";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useMySubjects } from "../../../features/subjects";
import { CoursePreviewPanel } from "../../../features/course-preview";
import { useNamespace } from "../../../i18n/useNamespace";

export default function CoursePreviewPage() {
  const { t, ready } = useNamespace("coursePreview");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects.filter((subject) => subject.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const resolvedId = selectedId ?? defaultId;

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      {isLoading || !ready ? <PageLoadingState /> : (
        <PageHeader
          icon={<Eye size={20} />}
          title={t("page.title")}
          subtitle={t("page.subtitle")}
          aside={subjects.length > 0 ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} /> : undefined}
        />
      )}
      {!isLoading && ready && subjects.length === 0 ? (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState glyph="knowledge" icon={<Book size={24} />} message={t("empty.noSubjects")} />
        </Surface>
      ) : null}
      {!isLoading && ready && resolvedId ? <CoursePreviewPanel subjectId={resolvedId} /> : null}
    </div>
  );
}
