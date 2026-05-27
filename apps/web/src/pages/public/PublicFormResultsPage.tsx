import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { usePublicFormStats } from "../../features/forms";
import { FormResponseStatsView } from "../../features/forms/components/responses/form-response-stats-view";
import { PublicFormLoading, PublicFormUnavailable } from "../../features/forms/components/public-form";

export default function PublicFormResultsPage() {
  const { t } = useTranslation("forms");
  const { token } = useParams<{ token: string }>();
  const { stats, loading, notFound } = usePublicFormStats(token);

  if (loading) return <PublicFormLoading />;

  if (notFound || !stats) {
    return (
      <PublicFormUnavailable
        title={t("publicResults.notFound")}
        message={t("publicResults.notFoundMsg")}
      />
    );
  }

  return (
    <div className="min-h-screen px-4 py-10" style={{ background: "var(--color-ink-100, #f9fafb)" }}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div
          className="rounded-none p-6"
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

        <FormResponseStatsView stats={stats} loading={false} />

        <p className="text-center text-xs pb-4" style={{ color: "var(--color-txt-4, #9ca3af)" }}>
          Tapiz LMS
        </p>
      </div>
    </div>
  );
}
