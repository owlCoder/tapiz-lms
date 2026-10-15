import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useNamespace } from "../../../i18n/useNamespace";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { EmptyState } from "@tapizlabs/ui";
import { SectionHeader } from "../../../features/dashboard";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { ExamDrawView, QuestionBankList, QuizList } from "../../../features/knowledge";
import { PracticalActivityList } from "../../../features/knowledge";
import { PublishedFlashcardSetList } from "../../../features/flashcards";
import { PlanGate } from "../../../features/plan/PlanGate";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

type KnowledgeTab = "banks" | "quizzes" | "practical" | "examDraw" | "flashcards";

export default function KnowledgePage() {
  // "flashcards" is loaded alongside "knowledge" because the Kartice tab renders
  // PublishedFlashcardSetList, which translates against that namespace.
  const { t } = useNamespace(["knowledge", "flashcards"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS: { id: KnowledgeTab; label: string; icon: React.ReactNode }[] = [
    { id: "banks",    label: t("tabs.banks"),    icon: <Icon.Book size={14} /> },
    { id: "quizzes",  label: t("tabs.quizzes"),  icon: <Icon.CheckSquare size={14} /> },
    { id: "practical",label: t("tabs.practical"), icon: <Icon.FileUpload size={14} /> },
    { id: "examDraw", label: t("tabs.examDraw"),   icon: <Icon.GraduationCap size={14} /> },
    { id: "flashcards", label: t("tabs.flashcards"), icon: <Icon.Layers size={14} /> },
  ];
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  // Deep-link support from the grading queue (?subjectId=&activityId=): auto-select subject +
  // "practical" tab and pass the target activity down to PracticalActivityList to auto-open its
  // submissions panel, then clear the URL params so subsequent in-page navigation (subject tabs,
  // activity list back button) isn't fighting stale URL state.
  const initialSubjectIdParam = searchParams.get("subjectId");
  const initialActivityIdParam = searchParams.get("activityId");
  const deepLinkSubjectId = initialSubjectIdParam ? Number(initialSubjectIdParam) : null;
  const deepLinkActivityId = initialActivityIdParam ? Number(initialActivityIdParam) : null;

  const [selectedId, setSelectedId] = useState<number | null>(deepLinkSubjectId);
  const [activeTab, setActiveTab] = useState<KnowledgeTab>(deepLinkActivityId ? "practical" : "banks");
  const [pendingActivityId] = useState<number | null>(deepLinkActivityId);

  useEffect(() => {
    if (deepLinkSubjectId === null) return;
    setSearchParams({}, { replace: true });
    // Deep-link params are only meaningful on first mount (navigated in from the grading queue);
    // intentionally not re-running this on every searchParams identity change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resolvedId = selectedId ?? defaultId;
  const resolvedSubject = subjects.find(s => s.id === resolvedId) ?? null;
  const activeTabIndex = TABS.findIndex((tab) => tab.id === activeTab);

  return (
      <PlanGate feature="quizzes" header={{ icon: <Icon.CheckSquare size={20} />, title: t("page.title"), subtitle: t("page.subtitle") }}>
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <PageLoadingState />
        ) : (
          <PageHeader
            title={t("page.title")}
            subtitle={t("page.subtitle")}
            icon={<Icon.CheckSquare size={20} />}
            aside={subjects.length > 0 ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} /> : null}
          />
        )}

        {!isLoading && subjects.length === 0 ? (
          <EmptyState glyph="knowledge"
            icon={<Icon.Book size={24} />}
            message={t("page.noSubjects")}
          />
        ) : !isLoading ? (
          <>
            {resolvedId && resolvedSubject && (
              <div className="flex flex-col gap-4">
                <SegmentedTabs activeId={activeTab} onChange={setActiveTab} items={TABS} />

                <div className="space-y-3">
                  {activeTab === "examDraw" ? (
                    <ExamDrawView subjectId={resolvedId} />
                  ) : (
                    <>
                      <SectionHeader title={TABS[activeTabIndex]?.label ?? ""} />
                      {activeTab === "banks"     && <QuestionBankList subjectId={resolvedId} />}
                      {activeTab === "flashcards" && <PublishedFlashcardSetList subjectId={resolvedId} />}
                      {activeTab === "quizzes"   && <QuizList subjectId={resolvedId} />}
                      {activeTab === "practical" && (
                        <PracticalActivityList
                          subjectId={resolvedId}
                          initialActivityId={pendingActivityId}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

          </>
        ) : null}
      </div>
      </PlanGate>
  );
}
