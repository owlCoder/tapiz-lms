import { useTranslation } from "react-i18next";
import { StatusBadge, type StatusBadgeVariant } from "@tapizlabs/ui";
import type { FacultyHealthScore } from "@tapizlabs/sdk/faculty-manager";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useFacultyHealthScore } from "../../hooks/useFacultyAnalytics";
import { ScoreRow } from "../analytics/ScoreRow";

const BAND_VARIANT: Record<FacultyHealthScore["band"], StatusBadgeVariant> = {
  green: "success",
  yellow: "warning",
  red: "danger",
};
const BAND_KEY = { green: "bandGreen", yellow: "bandYellow", red: "bandRed" } as const;

/** The faculty's score across the page, with the three things it is made of. */
export function FacultyHealthBand() {
  const { t } = useTranslation("admin");
  const { data, isLoading } = useFacultyHealthScore();

  if (isLoading) return <PageLoadingState size="compact" />;
  if (!data) return null;

  return (
    <section data-help="health" aria-label={t("fm.healthScore.title")} className="flex flex-col gap-5 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-5 shadow-(--tapiz-card-shadow) lg:flex-row lg:items-center lg:gap-10">
      <div className="shrink-0">
        <h2 className="text-sm font-bold text-txt-1">{t("fm.healthScore.title")}</h2>
        <p className="flex items-center gap-3">
          <span className="font-mono text-5xl font-bold tabular-nums text-txt-1">{data.score}</span>
          <StatusBadge variant={BAND_VARIANT[data.band]} label={t(`fm.healthScore.${BAND_KEY[data.band]}`)} />
        </p>
      </div>
      <div className="grid min-w-0 flex-1 gap-5 sm:grid-cols-3">
        {(["attendance", "grades", "activity"] as const).map((key) => (
          <ScoreRow key={key} label={t(`fm.healthScore.${key}`)} detail={t(`fm.healthScore.${key}Detail`)} score={data[key].score} />
        ))}
      </div>
    </section>
  );
}
