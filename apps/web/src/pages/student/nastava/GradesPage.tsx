// Student page listing score sheets grouped by subject with per-column scores.
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { EmptyState, Table } from "@tapizlabs/ui";
import { useStudentScoreSubjects } from "../../../features/scoresheet";
import { SubjectSection } from "../../../features/grades";
import { InfoBanner } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { notificationTargetFocus } from "../../../models/notifications/notificationTarget";

export default function GradesPage() {
  const { t } = useTranslation("subjects");
  const [searchParams] = useSearchParams();
  const { data: subjectGroups = [], isLoading } = useStudentScoreSubjects();
  const focus = useMemo(() => notificationTargetFocus(searchParams), [searchParams]);
  const focusedSheetId = focus?.type === "grade" ? focus.id : null;

  useEffect(() => {
    if (!focusedSheetId || isLoading) return;
    document.getElementById(`score-sheet-${focusedSheetId}`)?.focus();
  }, [focusedSheetId, isLoading, subjectGroups]);

  const totalSheets = useMemo(
    () => subjectGroups.reduce((sum, g) => sum + g.sheets.length, 0),
    [subjectGroups],
  );

  return (
      <div className="flex w-full flex-col gap-6 px-2 py-6 animate-fade-in-up">
        <PageHeader
          icon={<Table size={18} />}
          title={t("grades.page.title")}
          subtitle={
            isLoading
              ? ""
              : totalSheets > 0
              ? t("grades.page.subtitle", { count: subjectGroups.length, sheets: totalSheets })
              : t("grades.page.noSheets")
          }
        />

        <InfoBanner text={t("grades.page.info")} />

        {isLoading ? (
          <PageLoadingState />
        ) : subjectGroups.length === 0 ? (
          <EmptyState
            glyph="grades"
            icon={<Table size={24} />}
            title={t("grades.page.noSheets")}
            description={t("grades.page.empty")}
            size="large"
          />
        ) : (
          <div className="space-y-5">
            {subjectGroups.map((item) => (
              <SubjectSection key={item.subject.id} item={item} focusedSheetId={focusedSheetId} />
            ))}
          </div>
        )}
      </div>
  );
}
