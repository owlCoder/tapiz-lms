import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useEffect, useMemo, useState } from "react";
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
  const [desktopOnly, setDesktopOnly] = useState(false);
  const [createRequest, setCreateRequest] = useState(0);
  // Memoized so the workspace (and the query fan-out keyed off it) sees a stable list identity.
  const subjects = useMemo(
    () => rawSubjects
      .filter((s) => s.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  const hasSubjects = subjects.length > 0;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1279px)");
    const update = () => setDesktopOnly(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return (
    <PlanGate feature="documents">
      <div className="flex h-full min-h-0 w-full flex-col gap-5 px-2 py-6">
          {isLoading ? (
            <PageLoadingState />
          ) : (
            <PageHeader
              title={t("page.title")}
              subtitle={t("page.subtitle")}
              icon={<Icon.FileText size={20} />}
              action={!desktopOnly && hasSubjects ? (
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

          {!isLoading && hasSubjects && !desktopOnly && (
            <div className="flex min-h-0 flex-1">
              <DocumentsWorkspace subjects={subjects} createRequest={createRequest} />
            </div>
          )}

          {!isLoading && hasSubjects && desktopOnly && (
            <div className="flex-1 min-h-112 flex items-center justify-center">
              <div
                className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-border/60 bg-ink-300/60 px-7 py-9 text-center shadow-sm"
              >
                <Icon.Monitor size={140} className="pointer-events-none absolute -bottom-12 -right-8 rotate-6 text-primary-300 opacity-[0.035]" />
                <div
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/8 text-primary-300"
                >
                  <Icon.Monitor size={24} />
                </div>
                <div className="text-xl font-semibold" style={{ color: "var(--color-txt-1)" }}>
                  {t("desktopOnly.title")}
                </div>
                <p className="mt-3 text-sm leading-6 text-txt-3">
                  {t("desktopOnly.description")}
                </p>
              </div>
            </div>
          )}
      </div>
    </PlanGate>
  );
}
