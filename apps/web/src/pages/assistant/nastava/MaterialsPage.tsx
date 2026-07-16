import { useState, useMemo } from "react";
import { InfoBanner } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@tapizlabs/ui";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { AssistantMaterialList, DownloadArchiveButton } from "../../../features/materials/components";
import { SkeletonMaterialList } from "../../../shared/components/ui/skeleton/page-skeletons";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";

export default function MaterialsPage() {
  const { t } = useTranslation("subjects");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter(s => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const resolvedId = selectedId ?? defaultId;
  const selected = subjects.find(s => s.id === resolvedId) ?? null;

  return (
      <PlanGate feature="materials">
      <div className="flex flex-col gap-6 px-2 py-6 w-full">
        {isLoading ? (
          <SkeletonPageHeader />
        ) : (
          <div className="flex flex-col gap-3">
            <PageHeader
              title={t("materialsPage.title")}
              subtitle={t("materialsPage.subtitle")}
              icon={<Icon.Layers size={20} />}
            />
            <InfoBanner text={t("materialsPage.info")} />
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
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("materialsPage.noSubjects")}</p>
          </div>
        ) : <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} />}

        {/* Material list */}
        {!isLoading && selected && (
          <div className="flex justify-end">
            <DownloadArchiveButton subjectId={selected.id} />
          </div>
        )}
        {isLoading ? <SkeletonMaterialList /> : selected && <AssistantMaterialList subjectId={selected.id} />}
      </div>
      </PlanGate>
  );
}


