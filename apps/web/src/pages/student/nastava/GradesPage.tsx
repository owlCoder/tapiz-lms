// Student page listing score sheets grouped by subject with per-column scores.
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";
import { Table, Info } from "../../../shared/components/icons";
import { useStudentScoreSubjects } from "../../../features/scoresheet/hooks/useSheetQueries";
import { SubjectSection } from "../../../features/grades/components/SubjectSection";

export default function GradesPage() {
  const { t } = useTranslation("subjects");
  const { data: subjectGroups = [], isLoading } = useStudentScoreSubjects();

  const totalSheets = useMemo(
    () => subjectGroups.reduce((sum, g) => sum + g.sheets.length, 0),
    [subjectGroups],
  );

  return (
    <Layout wide>
      <div className="space-y-6" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Table size={18} className="text-primary-600 mt-1" />}
          title={t("grades.page.title")}
          subtitle={
            isLoading
              ? ""
              : totalSheets > 0
              ? t("grades.page.subtitle", { count: subjectGroups.length, sheets: totalSheets })
              : t("grades.page.noSheets")
          }
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>{t("grades.page.info")}</p>
        </div>

        {}
        {isLoading && (
          <div className="space-y-6">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-12 rounded" />
                  <Skeleton className="h-4 w-40" />
                </div>
                <div className="card space-y-3">
                  <Skeleton className="h-4 w-36" />
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[0, 1, 2].map((j) => (
                      <div key={j} className="bg-gray-50 rounded-xl p-3 space-y-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-6 w-12" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {}
        {!isLoading && subjectGroups.length === 0 && (
          <EmptyState message={t("grades.page.empty")} />
        )}

        {}
        {!isLoading && subjectGroups.length > 0 && (
          <div className="space-y-8">
            {subjectGroups.map((item) => (
              <SubjectSection key={item.subject.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
