// Student page listing score sheets grouped by subject with per-column scores.
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Skeleton } from "@tapizlabs/ui";
import { Table } from "@tapizlabs/ui";
import { useStudentScoreSubjects } from "../../../features/scoresheet";
import { SubjectSection } from "../../../features/grades";
import { InfoBanner } from "@tapizlabs/ui";

export default function GradesPage() {
  const { t } = useTranslation("subjects");
  const { data: subjectGroups = [], isLoading } = useStudentScoreSubjects();

  const totalSheets = useMemo(
    () => subjectGroups.reduce((sum, g) => sum + g.sheets.length, 0),
    [subjectGroups],
  );

  return (
      <div className="space-y-6 animate-fade-in-up">
        <PageHeader
          icon={<Table size={18} className="text-primary-300 mt-1" />}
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
          <div className="space-y-5">
            {[0, 1].map((i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200">
                <div className="flex items-center gap-3 border-b border-border/45 p-4 sm:p-5">
                  <Skeleton className="h-11 w-11 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-52" />
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <Skeleton className="mb-4 h-4 w-40" />
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                    {[0, 1, 2, 3, 4, 5].map((j) => (
                      <Skeleton key={j} className="h-24 rounded-2xl" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : subjectGroups.length === 0 ? (
          <section className="relative isolate flex min-h-80 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-ink-200 px-6 py-12 text-center shadow-sm">
            <Table aria-hidden="true" className="absolute -bottom-12 -left-10 h-40 w-40 -rotate-12 text-primary-300 opacity-[0.06]" />
            <Table aria-hidden="true" className="absolute -right-10 -top-12 h-40 w-40 rotate-12 text-primary-300 opacity-[0.07]" />
            <div className="relative z-10">
              <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
                <Table size={27} />
              </span>
              <h3 className="text-lg font-semibold text-txt-1">{t("grades.page.noSheets")}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-txt-3">{t("grades.page.empty")}</p>
            </div>
          </section>
        ) : (
          <div className="space-y-5">
            {subjectGroups.map((item) => (
              <SubjectSection key={item.subject.id} item={item} />
            ))}
          </div>
        )}
      </div>
  );
}

