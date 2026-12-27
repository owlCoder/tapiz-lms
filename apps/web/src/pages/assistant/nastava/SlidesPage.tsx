import { useMemo } from "react";
import { SlidesWorkspace } from "../../../features/slides";
import { NoSubjectsState, useMySubjects } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import "../../../features/slides/styles/slides.css";

export default function SlidesPage() {
  const { t } = useNamespace("slides");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = useMemo(
    () => rawSubjects.filter((s) => s.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  if (isLoading) return <PageLoadingState />;

  return (
    <div className="slides-page w-full">
      {subjects.length > 0 ? (
        <SlidesWorkspace subjects={subjects} />
      ) : (
        <div className="space-y-4">
          <ScreenTitle title={t("page.title")} />
          <NoSubjectsState />
        </div>
      )}
    </div>
  );
}
