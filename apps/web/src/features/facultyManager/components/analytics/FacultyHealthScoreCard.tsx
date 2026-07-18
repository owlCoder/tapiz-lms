import { useTranslation } from "react-i18next";
import { Skeleton, StatusBadge, type StatusBadgeVariant } from "@tapizlabs/ui";
import { useFacultyHealthScore } from "../../hooks/useFacultyAnalytics";
import type { FacultyHealthScore, HealthSubScore } from "@tapizlabs/sdk/faculty-manager";

const BAND_VARIANT: Record<FacultyHealthScore["band"], StatusBadgeVariant> = {
  green: "success",
  yellow: "warning",
  red: "danger",
};

export function FacultyHealthScoreCard() {
  const { t } = useTranslation("admin");
  const { data, isLoading } = useFacultyHealthScore();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      </div>
    );
  }
  if (!data) return null;

  const subScores: { label: string; detailLabel: string; sub: HealthSubScore }[] = [
    { label: t("fm.healthScore.attendance"), detailLabel: t("fm.healthScore.attendanceDetail"), sub: data.attendance },
    { label: t("fm.healthScore.grades"), detailLabel: t("fm.healthScore.gradesDetail"), sub: data.grades },
    { label: t("fm.healthScore.activity"), detailLabel: t("fm.healthScore.activityDetail"), sub: data.activity },
    { label: t("fm.healthScore.licenseUtilization"), detailLabel: t("fm.healthScore.licenseUtilizationDetail"), sub: data.licenseUtilization },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-ink-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold text-txt-3">{t("fm.healthScore.title")}</div>
          <p className="mt-1 max-w-md text-[12px] text-txt-4">{t("fm.healthScore.subtitle")}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="font-display text-[40px] font-bold leading-none text-txt-1">{data.score}</div>
          <StatusBadge variant={BAND_VARIANT[data.band]} label={t(`fm.healthScore.band${capitalize(data.band)}`)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
        {subScores.map(({ label, detailLabel, sub }) => (
          <SubScoreCell key={label} label={label} detailLabel={detailLabel} sub={sub} />
        ))}
      </div>
    </div>
  );
}

function SubScoreCell({ label, detailLabel, sub }: { label: string; detailLabel: string; sub: HealthSubScore }) {
  const barColor = sub.score >= 75 ? "bg-(--tapiz-success)" : sub.score >= 50 ? "bg-(--tapiz-warning)" : "bg-(--tapiz-danger)";
  return (
    <div className="flex flex-col gap-1.5 bg-ink-200 p-4">
      <div className="text-[11px] font-semibold text-txt-3">{label}</div>
      <div className="font-display text-2xl font-bold leading-none text-txt-1">{Math.round(sub.score)}</div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-300">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, Math.max(0, sub.score))}%` }} />
      </div>
      <div className="text-[11px] text-txt-4">{detailLabel}</div>
    </div>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
