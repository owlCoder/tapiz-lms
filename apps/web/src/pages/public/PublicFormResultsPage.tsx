import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { usePublicFormStats } from "../../features/forms";
import { FormResponseStatsView } from "../../features/forms";
import { DetailModal } from "../../features/forms";
import { ResponsesTable } from "../../features/forms";
import { ResponsesStats } from "../../features/forms";
import { PublicFormLoading, PublicFormUnavailable } from "../../features/forms";
import { Table, BarChart, Surface, EmptyState } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { PublicPageShell } from "../../shared/components/ui/PublicPageShell";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../shared/components/ui/segmentedTabStyles";

export default function PublicFormResultsPage() {
  const { t } = useTranslation("forms");
  const { token } = useParams<{ token: string }>();
  const { stats, data, loading, notFound } = usePublicFormStats(token);
  const [activeTab, setActiveTab] = useState<"tabela" | "statistika">("tabela");
  const [detailIdx, setDetailIdx] = useState<number | null>(null);

  if (loading) return <PublicFormLoading />;

  if (notFound || !stats) {
    return (
      <PublicFormUnavailable
        title={t("publicResults.notFound")}
        message={t("publicResults.notFoundMsg")}
      />
    );
  }

  const responses = data?.responses ?? [];
  const questions = data?.questions ?? [];

  return (
    <PublicPageShell>
      <div className="px-4 py-10">
      {detailIdx !== null && (
        <DetailModal
          response={responses[detailIdx]}
          questions={questions}
          index={detailIdx}
          onClose={() => setDetailIdx(null)}
          onPrev={detailIdx > 0 ? () => setDetailIdx(i => i! - 1) : null}
          onNext={detailIdx < responses.length - 1 ? () => setDetailIdx(i => i! + 1) : null}
        />
      )}

      <div className="mx-auto max-w-4xl space-y-6">

        <Surface radius="xl" padding="lg" className="border-t-2 border-t-primary-300 bg-ink-200/80 border-border-hi">
          <h1 className="text-xl font-bold mb-1 text-txt-1">
            {t("publicResults.title")}
          </h1>
          <p className="text-sm text-txt-3">
            {t("publicResults.subtitle")}
          </p>
        </Surface>

        <div className={segmentedTabContainerClass}>
          {(["tabela", "statistika"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={segmentedTabButtonClass({ active: activeTab === tab })}
            >
              {tab === "tabela" ? (
                <>
                  <span className={segmentedTabIconClass(activeTab === tab)}>
                    <Table size={13} />
                  </span>
                  {t("publicResults.tabTable")}
                </>
              ) : (
                <>
                  <span className={segmentedTabIconClass(activeTab === tab)}>
                    <BarChart size={13} />
                  </span>
                  {t("publicResults.tabStats")}
                </>
              )}
            </button>
          ))}
        </div>

        {activeTab === "tabela" && (
          responses.length > 0
            ? <>
                <ResponsesTable responses={responses} questions={questions} onViewDetails={setDetailIdx} />
                <ResponsesStats responses={responses} questionsCount={questions.length} />
              </>
            : <EmptyState glyph="forms" icon={<Table size={22} />} message={t("publicResults.noResponses")} />
        )}

        {activeTab === "statistika" && (
          <FormResponseStatsView stats={stats} loading={false} />
        )}

        <div className="flex items-center justify-center gap-2 py-6">
          <span className="text-xs text-txt-3">{t("publicResults.generatedBy")}</span>
          <div className="flex items-center gap-1.5 rounded-lg border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 py-1">
            <EcosystemLogoMark variant="lms" size={14} tone="mono" />
            <span className="text-xs font-bold tracking-tight text-txt-1">Tapiz LMS</span>
          </div>
        </div>

      </div>
      </div>
    </PublicPageShell>
  );
}

