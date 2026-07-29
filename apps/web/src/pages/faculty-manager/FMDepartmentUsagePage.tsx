import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Grid, ChevronDown, ChevronRight, Surface } from "@tapizlabs/ui";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";
import { SectionHeader } from "../../features/dashboard";
import { InfoBanner, useDepartmentUsage } from "../../features/admin";
import type { DepartmentUsageRowDto } from "../../features/admin";
import { formatBytes } from "../../features/storage-admin";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { useBillingUsageForecast } from "../../features/billing";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";

/**
 * Storage-growth forecast for the manager's own faculty (proposal #132).
 *
 * Reuses the existing `billingUsageForecast` endpoint, which already allows `faculty_manager` and
 * scopes to their own institution in the handler. Until now the only UI for it lived under
 * `/admin/*`, so the people who can actually act on a filling quota could not see it.
 */
function StorageForecastBanner({ facultyId }: { facultyId: number }) {
  const { t } = useTranslation("admin");
  const forecast = useBillingUsageForecast("faculty", facultyId);

  if (!forecast.data) return null;
  const { daysUntilStorageQuotaExceeded: days, sampleSize } = forecast.data;

  // Two snapshots are the minimum for a line; one point is a position, not a trend.
  if (sampleSize < 2) return null;
  if (days === 0) return <InfoBanner variant="warn" text={t("billingUsage.forecast.alreadyExceeded")} />;
  // Null means flat or shrinking usage, which never crosses the quota. Silence is the right
  // outcome: a "no risk" banner is noise on a page the manager checks for problems.
  if (days == null) return null;

  return (
    <InfoBanner
      variant={days <= 30 ? "warn" : "info"}
      text={t("billingUsage.forecast.eta", { count: days })}
    />
  );
}

function DepartmentUsageSkeletonRows() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <tr key={i} className="border-b border-border/60 last:border-b-0">
          <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-10" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-14" /></td>
        </tr>
      ))}
    </>
  );
}

function DepartmentRow({ row, expanded, onToggle }: { row: DepartmentUsageRowDto; expanded: boolean; onToggle: () => void }) {
  const { t } = useTranslation("admin");
  const hasSmerBreakdown = row.bySmer.length > 0;

  return (
    <>
      <tr className="border-b border-border/60 last:border-b-0 hover:bg-ink-300/40 transition-colors">
        <td className="font-semibold px-4 py-3 text-sm text-txt-1 whitespace-nowrap">
          <button
            type="button"
            onClick={onToggle}
            disabled={!hasSmerBreakdown}
            className="flex items-center gap-1.5 disabled:cursor-default"
          >
            {hasSmerBreakdown ? (expanded ? <ChevronDown size={13} className="text-txt-4" /> : <ChevronRight size={13} className="text-txt-4" />) : <span className="w-3.25" />}
            {row.departmentName}
          </button>
        </td>
        <td className="px-4 py-3 text-sm text-txt-3 whitespace-nowrap">{row.activeStudentCount}</td>
        <td className="px-4 py-3 text-sm text-txt-3 whitespace-nowrap">
          {row.maxStorageBytes != null ? formatBytes(row.maxStorageBytes) : t("departmentUsage.noQuota")}
        </td>
        <td className="px-4 py-3 text-sm text-txt-3 whitespace-nowrap">
          {row.maxLicenseSeats ?? t("departmentUsage.noQuota")}
        </td>
      </tr>
      {expanded && hasSmerBreakdown && row.bySmer.map((s) => (
        <tr key={s.smer} className="border-b border-border/60 last:border-b-0 bg-ink-300/20">
          <td className="px-4 py-2.5 pl-9 text-xs text-txt-4 whitespace-nowrap">{t("departmentUsage.smer")} · {s.smer}</td>
          <td className="px-4 py-2.5 text-xs text-txt-4 whitespace-nowrap">{s.activeStudentCount}</td>
          <td className="px-4 py-2.5" colSpan={2} />
        </tr>
      ))}
    </>
  );
}

export default function FMDepartmentUsagePage() {
  const { t } = useTranslation("admin");
  const { user } = useAuth();
  const facultyId = user?.facultyId ?? null;

  const usage = useDepartmentUsage(facultyId);
  const rows = usage.data ?? [];
  const [expandedDeptId, setExpandedDeptId] = useState<number | null>(null);

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<Grid size={18} />}
        title={t("departmentUsage.title")}
        subtitle={t("departmentUsage.subtitle")}
        aside={<InfoBanner text={t("departmentUsage.info")} />}
      />

      {facultyId != null && <StorageForecastBanner facultyId={facultyId} />}

      <section>
        <SectionHeader num="01" title={t("departmentUsage.title")} />

        <Surface radius="xl" padding="none" className="mt-4 max-w-full overflow-hidden border-border/60">
          <div className="overflow-x-auto">
            <table className="min-w-160 w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/60 bg-ink-300">
                  {[
                    t("departmentUsage.columns.name"),
                    t("departmentUsage.columns.activeStudents"),
                    t("departmentUsage.columns.maxStorage"),
                    t("departmentUsage.columns.maxSeats"),
                  ].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs font-semibold text-txt-4 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usage.isLoading && <DepartmentUsageSkeletonRows />}
                {usage.isError && (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-sm text-signal-400">{t("departmentUsage.errors.generic")}</td></tr>
                )}
                {!usage.isLoading && !usage.isError && rows.map((row) => (
                  <DepartmentRow
                    key={row.departmentId}
                    row={row}
                    expanded={expandedDeptId === row.departmentId}
                    onToggle={() => setExpandedDeptId((cur) => (cur === row.departmentId ? null : row.departmentId))}
                  />
                ))}
                {!usage.isLoading && !usage.isError && rows.length === 0 && (
                  <tr><td colSpan={4}><TableEmptyState icon={<Grid size={28} className="text-txt-3" />} message={t("departmentUsage.empty")} /></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Surface>

        <p className="mt-3 text-2xs text-txt-4">{t("departmentUsage.studentCountCaveat")}</p>
      </section>
    </div>
  );
}
