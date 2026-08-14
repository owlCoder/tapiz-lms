import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  EmptyState,
  Plus,
  Surface,
  SegmentedTabs,
  Calendar,
  FileText,
} from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import * as Icon from "@tapizlabs/ui";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantExamsPanel } from "../../../features/exams";
import { useMySubjects } from "../../../features/subjects";
import { useAuth } from "../../../features/auth";
import ExamPaperPage from "./ExamPaperPage";

type ExamsTab = "terms" | "assembly";

export default function ExamsPage() {
  const { t } = useTranslation("subjects");
  const { user } = useAuth();
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const subjectStorageKey = `tapiz:assistant:exams:subject:${user?.sub ?? "current"}`;
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (!user?.sub || typeof window === "undefined") return null;
    const storedId = Number(window.localStorage.getItem(subjectStorageKey));
    return Number.isInteger(storedId) ? storedId : null;
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ExamsTab>("terms");

  const resolvedId = subjects.some((subject) => subject.id === selectedId)
    ? selectedId
    : defaultId;

  useEffect(() => {
    if (!user?.sub || resolvedId === null) return;
    window.localStorage.setItem(subjectStorageKey, String(resolvedId));
  }, [resolvedId, subjectStorageKey, user?.sub]);

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      {isLoading ? (
        <PageLoadingState />
      ) : (
        <PageHeader
          title={t("examsPage.title")}
          subtitle={t("examsPage.subtitle")}
          icon={<Icon.Calendar size={20} />}
          action={
            activeTab === "terms" ? (
              <Button
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}
              >
                {t("exams.newTerm")}
              </Button>
            ) : undefined
          }
          aside={
            subjects.length > 0 ? (
              <AssistantSubjectTabs
                subjects={subjects}
                selectedId={resolvedId}
                onSelect={setSelectedId}
              />
            ) : null
          }
        />
      )}

      {!isLoading && subjects.length === 0 ? (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState
            glyph="schedule"
            icon={<Icon.Calendar size={24} />}
            message={t("examsPage.noSubjects")}
          />
        </Surface>
      ) : null}

      {!isLoading && resolvedId && (
        <>
          <SegmentedTabs
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as ExamsTab)}
            items={[
              {
                id: "terms",
                label: t("exams.tabs.terms"),
                icon: <Calendar size={16} />,
              },
              {
                id: "assembly",
                label: t("exams.tabs.assembly"),
                icon: <FileText size={16} />,
              },
            ]}
          />
          {activeTab === "terms" ? (
            <AssistantExamsPanel
              subjectId={resolvedId}
              subjectName={
                subjects.find((s) => s.id === resolvedId)?.name ?? ""
              }
              createOpen={createOpen}
              onCreateOpenChange={setCreateOpen}
            />
          ) : (
            <ExamPaperPage key={resolvedId} subjectId={resolvedId} />
          )}
        </>
      )}
    </div>
  );
}
