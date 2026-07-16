import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoBanner, PageHeader, Skeleton, SkeletonPageHeader } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantExamsPanel } from "../../../features/exams";
import { useMySubjects } from "../../../features/subjects";

export default function ExamsPage() {
  const { t } = useTranslation("subjects");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const resolvedId = selectedId ?? defaultId;

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      {isLoading ? (
        <SkeletonPageHeader />
      ) : (
        <div className="flex flex-col gap-3">
          <PageHeader
            title={t("examsPage.title")}
            subtitle={t("examsPage.subtitle")}
            icon={<Icon.Calendar size={20} />}
          />
          <InfoBanner text={t("examsPage.info")} />
        </div>
      )}

      {isLoading ? (
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-40" />)}
        </div>
      ) : subjects.length === 0 ? (
        <p className="py-12 text-center text-sm text-txt-3">{t("examsPage.noSubjects")}</p>
      ) : (
        <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} />
      )}

      {!isLoading && resolvedId && (
        <AssistantExamsPanel
          subjectId={resolvedId}
          subjectName={subjects.find((s) => s.id === resolvedId)?.name ?? ""}
        />
      )}
    </div>
  );
}
