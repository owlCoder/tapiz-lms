import { useState } from "react";
import { Book, EmptyState, Grid, Surface } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../../shared/components/ui/ThemedPageHeader";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { CourseDesignWorkspace } from "../../../features/course-design";
import { useNamespace } from "../../../i18n/useNamespace";

export default function CourseDesignPage() {
  const { t } = useNamespace("courseDesign");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  return <div className="space-y-5">
    <PageHeader icon={<Grid size={20} />} title={t("page.title")} subtitle={t("page.subtitle")} aside={<SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="w-full" showLoadingState={false} />} />
    {!subjectId ? <Surface padding="none" className="overflow-hidden"><EmptyState glyph="knowledge" icon={<Book size={24} />} title={t("page.emptyTitle")} description={t("page.emptyDescription")} /></Surface> : <CourseDesignWorkspace subjectId={subjectId} />}
  </div>;
}
