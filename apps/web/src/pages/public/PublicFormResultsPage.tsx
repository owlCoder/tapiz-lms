import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { usePublicFormStats } from "../../features/forms";
import { FormResponseStatsView } from "../../features/forms";
import { DetailModal } from "../../features/forms";
import { ResponsesTable } from "../../features/forms";
import { ResponsesStats } from "../../features/forms";
import { PublicFormLoading, PublicFormUnavailable } from "../../features/forms";
import { Table, BarChart } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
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
    <div className="min-h-screen px-4 py-10" style={{ background: "var(--color-ink-100, #f9fafb)" }}>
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

        <div
          className="p-6"
          style={{
            background: "var(--color-ink-200)",
            border: "1px solid var(--color-border-hi)",
            borderTop: "3px solid var(--color-primary-300)",
          }}
        >
          <h1 className="text-xl font-bold mb-1" style={{ color: "var(--color-txt-1)" }}>
            {t("publicResults.title")}
          </h1>
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
            {t("publicResults.subtitle")}
          </p>
        </div>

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
            : <p className="text-sm text-center py-10" style={{ color: "var(--color-txt-3)" }}>
                {t("publicResults.noResponses")}
              </p>
        )}

        {activeTab === "statistika" && (
          <FormResponseStatsView stats={stats} loading={false} />
        )}

        <div className="flex items-center justify-center gap-2 py-6">
          <span className="text-xs" style={{ color: "var(--color-txt-3)" }}>{t("publicResults.generatedBy")}</span>
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded"
            style={{ background: "var(--color-primary-900, #0a4f60)" }}
          >
            <EcosystemLogoMark variant="lms" size={14} />
            <span className="text-xs font-bold tracking-tight text-white">Tapiz LMS</span>
          </div>
        </div>

      </div>
    </div>
  );
}


