import { useEffect, useMemo, useState } from "react";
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
  const [desktopOnly, setDesktopOnly] = useState(false);
  const subjects = rawSubjects
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const hasSubjects = useMemo(() => subjects.length > 0, [subjects]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1279px)");
    const update = () => setDesktopOnly(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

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

          {!isLoading && hasSubjects && !desktopOnly && (
            <div className="flex-1 min-h-0 flex">
              <DocumentsWorkspace subjects={subjects} />
            </div>
          )}

          {!isLoading && hasSubjects && desktopOnly && (
            <div className="flex-1 min-h-[28rem] flex items-center justify-center">
              <div
                className="w-full max-w-lg rounded-md border px-6 py-8 text-center"
                style={{ borderColor: "var(--color-border-hi)", background: "var(--color-ink-300)" }}
              >
                <div
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-sm border"
                  style={{ borderColor: "var(--color-border)", color: "var(--color-primary-300)", background: "var(--color-ink-200)" }}
                >
                  <Icon.Monitor size={24} />
                </div>
                <div className="text-xl font-semibold" style={{ color: "var(--color-txt-1)" }}>
                  {t("desktopOnly.title")}
                </div>
                <p className="mt-3 text-sm leading-7" style={{ color: "var(--color-txt-3)" }}>
                  {t("desktopOnly.description")}
                </p>
              </div>
            </div>
          )}
        </div>
      </PlanGate>
    </Layout>
  );
}
