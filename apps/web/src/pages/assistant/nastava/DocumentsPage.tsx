import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { InfoBanner, PageHeader, SkeletonPageHeader } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import Layout from "../../../shared/components/layout/UILayout";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";
import { DocumentsWorkspace } from "../../../features/documents";

export default function DocumentsPage() {
  const { t } = useTranslation("documents");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const hasSubjects = useMemo(() => subjects.length > 0, [subjects]);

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

          {!isLoading && <InfoBanner text={t("page.info")} />}

          {!isLoading && !hasSubjects ? (
            <div className="py-12 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
              <Icon.FileText size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
              <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("page.noSubjects")}</p>
            </div>
          ) : null}

          {!isLoading && hasSubjects && (
            <div className="flex-1 min-h-0 flex">
              <DocumentsWorkspace subjects={subjects} />
            </div>
          )}
        </div>
      </PlanGate>
    </Layout>
  );
}
