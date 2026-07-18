import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { InfoBanner } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { PageHeader } from "@tapizlabs/ui";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { SkeletonKnowledgeList } from "../../../shared/components/ui/skeleton/page-skeletons";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { SectionHeader } from "../../../features/dashboard";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { ExamDrawView, QuestionBankList, QuizList } from "../../../features/knowledge";
import { PracticalActivityList } from "../../../features/knowledge";
import { PlanGate } from "../../../features/plan/PlanGate";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

type KnowledgeTab = "banks" | "quizzes" | "practical" | "examDraw";

export default function KnowledgePage() {
  const { t } = useNamespace("knowledge");
  const [searchParams, setSearchParams] = useSearchParams();
  const TABS: { id: KnowledgeTab; label: string; icon: React.ReactNode }[] = [
    { id: "banks",    label: t("tabs.banks"),    icon: <Icon.Book size={14} /> },
    { id: "quizzes",  label: t("tabs.quizzes"),  icon: <Icon.CheckSquare size={14} /> },
    { id: "practical",label: t("tabs.practical"), icon: <Icon.FileUpload size={14} /> },
    { id: "examDraw", label: t("tabs.examDraw"),   icon: <Icon.GraduationCap size={14} /> },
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
      <PlanGate feature="quizzes">
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <div className="flex flex-col gap-3">
            <PageHeader
              title={t("page.title")}
              subtitle={t("page.subtitle")}
              icon={<Icon.CheckSquare size={20} />}
            />
            <InfoBanner text={t("page.info")} />
          </div>
        )}

        {/* Subject tabs */}
        {isLoading ? (
          <div className="flex gap-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-40" />)}
          </div>
        ) : subjects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-hi py-12 text-center">
            <Icon.Book size={28} className="mx-auto mb-2 text-txt-4" />
            <p className="text-sm text-txt-3">{t("page.noSubjects")}</p>
          </div>
        ) : (
          <>
            <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} />

            {isLoading && <SkeletonKnowledgeList />}

            {resolvedId && resolvedSubject && (
              <div className="flex flex-col gap-4">
                <SegmentedTabs activeId={activeTab} onChange={setActiveTab} items={TABS} />

                <div className="space-y-3">
                  {activeTab === "examDraw" ? (
                    <ExamDrawView subjectId={resolvedId} />
                  ) : (
                    <>
                      <SectionHeader num="01" title={TABS[activeTabIndex]?.label ?? ""} />
                      {activeTab === "banks"     && <QuestionBankList subjectId={resolvedId} />}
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
        )}
      </div>
      </PlanGate>
  );
}


