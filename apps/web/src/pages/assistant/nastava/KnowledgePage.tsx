import { useState, useMemo } from "react";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SkeletonPageHeader, SkeletonKnowledgeList } from "../../../shared/components/ui/skeleton/PageSkeletons";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../../shared/components/icons";
import { useMySubjects } from "../../../features/subjects/hooks/useSubjectQueries";
import { QuestionBankList } from "../../../features/knowledge/components/theoretical/QuestionBankList";
import { QuizList } from "../../../features/knowledge/components/theoretical/QuizList";
import { PracticalActivityList } from "../../../features/knowledge/components/practical/PracticalActivityList";
import { SendNotificationModal } from "../../../features/notifications/SendNotificationModal";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Bell } from "../../../shared/components/icons";

type KnowledgeTab = "banks" | "quizzes" | "practical";

const TABS: { id: KnowledgeTab; label: string; icon: React.ReactNode }[] = [
  { id: "banks", label: "Banka pitanja", icon: <Icon.Book size={14} /> },
  { id: "quizzes", label: "Kvizovi", icon: <Icon.CheckSquare size={14} /> },
  { id: "practical", label: "Praktična provera", icon: <Icon.FileUpload size={14} /> },
];

export default function KnowledgePage() {
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<KnowledgeTab>("banks");
  const [showNotif, setShowNotif] = useState(false);

  const resolvedId = selectedId ?? defaultId;
  const resolvedSubject = subjects.find(s => s.id === resolvedId) ?? null;

  return (
    <Layout wide>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <PageHeader
            title="Provera znanja"
            subtitle="Kvizovi, banke pitanja i aktivnosti za ocenjivanje studenata"
            icon={<Icon.CheckSquare size={20} />}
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
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nemate aktivnih predmeta.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
                Izaberite predmet
              </p>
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
            </div>

            {isLoading && <SkeletonKnowledgeList />}

            {resolvedId && resolvedSubject && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                    {TABS.map(tab => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                            active ? "bg-white shadow-sm" : "hover:text-gray-700"
                          }`}
                          style={{ color: active ? "var(--color-txt-1)" : "var(--color-txt-3)" }}
                        >
                          {tab.icon}
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Bell size={13} />}
                    onClick={() => setShowNotif(true)}
                  >
                    Obaveštenja
                  </Button>
                </div>

                <div>
                  {activeTab === "banks"     && <QuestionBankList subjectId={resolvedId} />}
                  {activeTab === "quizzes"   && <QuizList subjectId={resolvedId} />}
                  {activeTab === "practical" && <PracticalActivityList subjectId={resolvedId} />}
                </div>
              </div>
            )}

            {showNotif && resolvedSubject && (
              <SendNotificationModal
                subjectId={resolvedSubject.id}
                subjectName={resolvedSubject.name}
                onClose={() => setShowNotif(false)}
              />
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
