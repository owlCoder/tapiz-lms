import { useState, useEffect } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SkeletonPageHeader, SkeletonKnowledgeList } from "../../components/ui/skeleton/PageSkeletons";
import { Skeleton } from "../../components/ui/skeleton/Skeleton";
import * as Icon from "../../components/icons";
import { useEnrolledSubjects } from "../../hooks/subjects/useSubjectQueries";
import { StudentQuizList } from "../../components/knowledge/theoretical/StudentQuizList";
import { StudentPracticalView } from "../../components/knowledge/practical/StudentPracticalView";

type Tab = "quizzes" | "practical";

export default function StudentKnowledgePage() {
  const { data: rawSubjects = [], isLoading } = useEnrolledSubjects();
  const subjects = rawSubjects
    .filter((s: any) => s.isActive !== false)
    .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("quizzes");

  useEffect(() => {
    if (subjects.length > 0 && selectedId === null) {
      setSelectedId(subjects[0].id);
    }
  }, [subjects.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Layout>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            title="Provera znanja"
            subtitle="Teorijska i praktična provera znanja po predmetima"
            icon={<Icon.CheckSquare size={20} />}
          />
        )}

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
          <>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
                Predmet
              </p>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s: any) => {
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

            {isLoading && <SkeletonKnowledgeList />}

            {selectedId && (
              <div className="flex flex-col gap-4">
                <div className="flex gap-1 border-b" style={{ borderColor: "var(--color-border-hi)" }}>
                  {([
                    { id: "quizzes" as Tab, label: "Teorijska provera", icon: <Icon.CheckSquare size={14} /> },
                    { id: "practical" as Tab, label: "Praktična provera", icon: <Icon.FileUpload size={14} /> },
                  ]).map(tab => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold transition-colors"
                        style={{
                          color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
                          borderBottom: active ? "2px solid var(--color-primary-300)" : "2px solid transparent",
                          marginBottom: -1,
                          background: "transparent",
                        }}
                      >
                        {tab.icon}
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  {activeTab === "quizzes"   && <StudentQuizList subjectId={selectedId} />}
                  {activeTab === "practical" && <StudentPracticalView subjectId={selectedId} />}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
