import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader, Skeleton, SkeletonPageHeader } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import Layout from "../../../shared/components/layout/UILayout";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";
import { DocumentsWorkspace } from "../../../features/documents";

export default function DocumentsPage() {
  const { t } = useTranslation("documents");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const defaultId = useMemo(() => subjects[0]?.id ?? null, [subjects]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const resolvedId = selectedId ?? defaultId;
  const selected = subjects.find((s) => s.id === resolvedId) ?? null;

  return (
    <Layout wide>
      <PlanGate feature="documents">
        <div className="flex flex-col gap-6 px-2 py-6 w-full h-full min-h-0">
          {isLoading ? (
            <SkeletonPageHeader />
          ) : (
            <PageHeader
              title={t("page.title")}
              subtitle={t("page.subtitle")}
              icon={<Icon.FileText size={20} />}
            />
          )}

          {isLoading ? (
            <div className="flex gap-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-40" />)}
            </div>
          ) : subjects.length === 0 ? (
            <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
              <Icon.FileText size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
              <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("page.noSubjects")}</p>
            </div>
          ) : (
            <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={setSelectedId} />
          )}

          {!isLoading && selected && (
            <div className="flex-1 min-h-0 flex">
              <DocumentsWorkspace key={selected.id} subjectId={selected.id} />
            </div>
          )}
        </div>
      </PlanGate>
    </Layout>
  );
}
