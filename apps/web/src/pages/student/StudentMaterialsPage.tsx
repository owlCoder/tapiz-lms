import { useState, useEffect } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { StudentMaterialView } from "../../components/materials/StudentMaterialView";
import { SkeletonPageHeader } from "../../components/ui/skeleton/PageSkeletons";
import { Skeleton } from "../../components/ui/skeleton/Skeleton";
import * as Icon from "../../components/icons";
import { useEnrolledSubjects } from "../../hooks/subjects/useSubjectQueries";

export default function StudentMaterialsPage() {
  const { data: rawSubjects = [], isLoading } = useEnrolledSubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (subjects.length > 0 && selectedId === null) {
      setSelectedId(subjects[0].id);
    }
  }, [subjects.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const selected = subjects.find(s => s.id === selectedId) ?? null;

  return (
    <Layout wide>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            title="Materijali"
            subtitle={`${subjects.length} ${subjects.length === 1 ? "predmet" : "predmeta"}`}
            icon={<Icon.Book size={20} />}
          />
        )}

        {/* Subject tabs */}
        {isLoading ? (
          <div className="flex gap-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-40" />)}
          </div>
        ) : subjects.length === 0 ? (
          <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
            <Icon.Book size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Niste upisani ni na jedan predmet.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
              Izaberite predmet
            </p>
            <div className="flex flex-wrap gap-2">
              {subjects.map(s => {
                const active = selectedId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className="flex flex-col items-start px-3 py-2 text-left transition-colors"
                    style={{
                      background: active ? "rgba(94,231,255,0.08)" : "var(--color-ink-300)",
                      border: active ? "1px solid var(--color-primary-300)" : "1px solid var(--color-border-hi)",
                      borderTop: active ? "2px solid var(--color-primary-300)" : "2px solid transparent",
                    }}
                  >
                    <span className="text-xs font-semibold" style={{ color: active ? "var(--color-primary-300)" : "var(--color-txt-2)" }}>
                      {s.name}
                    </span>
                    <span className="text-[10px] font-mono mt-0.5" style={{ color: "var(--color-txt-4)" }}>
                      {s.academicYear}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Material view */}
        {selected && <StudentMaterialView subjectId={selected.id} />}
      </div>
    </Layout>
  );
}
