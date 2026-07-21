import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantSyllabusPanel } from "../../../features/syllabus";
import { useMySubjects } from "../../../features/subjects";

export default function SyllabusPage() {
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
        <PageHeader
          title={t("syllabusPage.title")}
          subtitle={t("syllabusPage.subtitle")}
          icon={<Icon.Book size={20} />}
          aside={subjects.length > 0 ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} /> : null}
        />
      )}

      {!isLoading && subjects.length === 0 ? (
        <p className="py-12 text-center text-sm text-txt-3">{t("syllabusPage.noSubjects")}</p>
      ) : null}

      {!isLoading && resolvedId && <AssistantSyllabusPanel subjectId={resolvedId} />}
    </div>
  );
}
