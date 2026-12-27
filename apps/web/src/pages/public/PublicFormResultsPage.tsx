import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { usePublicFormStats } from "../../features/forms";
import { FormResponseStatsView } from "../../features/forms";
import { DetailModal } from "../../features/forms";
import { ResponsesTable } from "../../features/forms";
import { ResponsesStats } from "../../features/forms";
import { PublicFormLoading, PublicFormUnavailable } from "../../features/forms";
import { Table, Surface, EmptyState } from "@tapizlabs/ui";
import { LmsMark } from "../../shared/components/ui/LmsMark";
import { PublicPageShell } from "../../shared/components/ui/PublicPageShell";
import { InspectorSection } from "../../shared/components/ui/InspectorSection";

export default function PublicFormResultsPage() {
  const { t } = useTranslation("forms");
  const { token } = useParams<{ token: string }>();
  const { stats, data, loading, notFound } = usePublicFormStats(token);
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

        {responses.length > 0 ? (
          <>
            <ResponsesStats responses={responses} questionsCount={questions.length} />
            <ResponsesTable responses={responses} questions={questions} onViewDetails={setDetailIdx} />
          </>
        ) : (
          <EmptyState size="large" icon={<Table size={22} />} title={t("publicResults.noResponses")} />
        )}

        <Surface radius="xl" padding="none">
          <InspectorSection title={t("publicResults.tabStats")} collapsible defaultOpen={responses.length === 0}>
            <FormResponseStatsView stats={stats} loading={false} />
          </InspectorSection>
        </Surface>

        <div className="flex items-center justify-center gap-2 py-6">
          <span className="text-xs text-txt-3">{t("publicResults.generatedBy")}</span>
          <div className="flex items-center gap-1.5 rounded-lg border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 py-1">
            <LmsMark size={14} />
            <span className="text-xs font-bold tracking-tight text-txt-1">Tapiz LMS</span>
          </div>
        </div>

      </div>
      </div>
    </PublicPageShell>
  );
}

