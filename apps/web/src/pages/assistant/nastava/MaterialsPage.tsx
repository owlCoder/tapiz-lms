import { useState, useMemo } from "react";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { AssistantMaterialList } from "../../../features/materials/components/AssistantMaterialList";
import { SkeletonPageHeader, SkeletonMaterialList } from "../../../shared/components/ui/skeleton/PageSkeletons";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../../shared/components/icons";
import { useMySubjects } from "../../../features/subjects/hooks/useSubjectQueries";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function MaterialsPage() {
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const resolvedId = selectedId ?? defaultId;
  const selected = subjects.find(s => s.id === resolvedId) ?? null;

  return (
    <Layout wide>
      <PlanGate feature="materials">
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <div className="flex flex-col gap-3">
            <PageHeader
              title="Materijali"
              subtitle="Nastavni materijali i fajlovi organizovani po predmetima"
              icon={<Icon.Layers size={20} />}
            />
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
              <Icon.Info size={14} className="shrink-0 mt-0.5" />
              <p>Dodajte nastavne materijale, prezentacije i fajlove vezane za predmet. Studenti mogu preuzimati materijale u okviru predmeta na koji su upisani.</p>
            </div>
          </div>
        )}

        {/* Subject tabs */}
        {isLoading ? (
          <div className="flex gap-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-40" />)}
          </div>
        ) : subjects.length === 0 ? (
          <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
            <Icon.Layers size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nemate aktivnih predmeta.</p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {subjects.map(s => {
              const active = resolvedId === s.id;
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
        )}

        {/* Material list */}
        {isLoading ? <SkeletonMaterialList /> : selected && <AssistantMaterialList subjectId={selected.id} />}
      </div>
      </PlanGate>
    </Layout>
  );
}
