import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, InfoBanner, Surface } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import * as Icon from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { PlanGate } from "../../../features/plan/PlanGate";
import { DocumentsWorkspace } from "../../../features/documents";

export default function DocumentsPage() {
  const { t } = useTranslation("documents");
  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const [createRequest, setCreateRequest] = useState(0);
  // Memoized so the workspace (and the query fan-out keyed off it) sees a stable list identity.
  const subjects = useMemo(
    () => rawSubjects
      .filter((s) => s.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  const hasSubjects = subjects.length > 0;

  return (
    <PlanGate feature="documents" header={{ icon: <Icon.FileText size={20} />, title: t("page.title"), subtitle: t("page.subtitle") }}>
      <div className="documents-page flex h-full min-h-0 w-full flex-col gap-5 px-2 py-6">
          {isLoading ? (
            <PageLoadingState />
          ) : (
            <PageHeader
              title={t("page.title")}
              subtitle={t("page.subtitle")}
              icon={<Icon.FileText size={20} />}
              action={hasSubjects ? (
                <Button
                  variant="primary"
                  icon={<Icon.Plus size={14} />}
                  onClick={() => setCreateRequest((n) => n + 1)}
                >
                  {t("actions.newDocument")}
                </Button>
              ) : null}
              aside={<InfoBanner text={t("page.info")} />}
            />
          )}

          {!isLoading && !hasSubjects ? (
            <Surface padding="none" className="overflow-hidden">
              <EmptyState glyph="documents" icon={<Icon.FileText size={24} />} message={t("page.noSubjects")} />
            </Surface>
          ) : null}

          {!isLoading && hasSubjects && (
            <div className="flex min-h-0 flex-1">
              <DocumentsWorkspace subjects={subjects} createRequest={createRequest} />
            </div>
          )}
      </div>
    </PlanGate>
  );
}
