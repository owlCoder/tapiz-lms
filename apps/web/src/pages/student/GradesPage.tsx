// src/pages/grades/GradesPage.tsx
import { useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { Skeleton } from "../../components/ui/feedback/Skeleton";
import { Table } from "../../components/icons";
import { useStudentScoreSubjects } from "../../hooks/useQueries";
import { SubjectSection } from "../../components/grades/SubjectSection";

export default function GradesPage() {
  const { data: subjectGroups = [], isLoading } = useStudentScoreSubjects();

  const totalSheets = useMemo(
    () => subjectGroups.reduce((sum, g) => sum + g.sheets.length, 0),
    [subjectGroups],
  );

  return (
    <Layout>
      <div className="space-y-6" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Table size={18} className="text-primary-600 mt-1" />}
          title="Moji poeni"
          subtitle={
            isLoading
              ? ""
              : totalSheets > 0
              ? `${subjectGroups.length} ${subjectGroups.length === 1 ? "predmeta" : "predmeta"} · ${totalSheets} ${totalSheets === 1 ? "tabela" : "tabele"}`
              : "Nema tabela poena"
          }
        />

        {/* Loading skeletons */}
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

        {/* Empty state */}
        {!isLoading && subjectGroups.length === 0 && (
          <EmptyState message="Asistenti još nisu kreirali tabele poena za vaše predmete." />
        )}

        {/* Subject sections */}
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