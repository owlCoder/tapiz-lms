import { useMemo } from "react";
import { DocumentsWorkspace } from "../../../features/documents";
import { NoSubjectsState, useMySubjects } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

export default function DocumentsPage() {
  const { t } = useNamespace("documents");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  // Memoized so the workspace (and the query fan-out keyed off it) sees a stable list identity.
  const subjects = useMemo(
    () => rawSubjects.filter((s) => s.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  if (isLoading) return <PageLoadingState />;
  if (subjects.length > 0) return <DocumentsWorkspace subjects={subjects} />;

  return (
    <div className="w-full space-y-4">
      <ScreenTitle title={t("page.title")} />
      <NoSubjectsState />
    </div>
  );
}
