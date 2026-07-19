import { useTranslation } from "react-i18next";
import { PageHeader, Grid } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { InfoBanner, useDepartmentUsage } from "../../features/admin";
import { formatBytes } from "../../features/storage-admin";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";

function DepartmentUsageSkeletonRows() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <tr key={i} className="border-b border-border last:border-b-0">
          <td className="px-3 py-3"><Skeleton className="h-4 w-32" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-10" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-20" /></td>
          <td className="px-3 py-3"><Skeleton className="h-4 w-14" /></td>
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

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader icon={<Grid size={18} />} title={t("departmentUsage.title")} subtitle={t("departmentUsage.subtitle")} />
      <InfoBanner text={t("departmentUsage.info")} />

      <section>
        <SectionHeader num="01" title={t("departmentUsage.title")} />

        <div className="rounded-lg mt-4 max-w-full overflow-hidden border border-border bg-ink-200">
          <div className="overflow-x-auto">
            <table className="min-w-160 w-full text-left border-collapse">
              <thead className="bg-ink-300 border-b border-border">
                <tr>
                  {[
                    t("departmentUsage.columns.name"),
                    t("departmentUsage.columns.activeStudents"),
                    t("departmentUsage.columns.maxStorage"),
                    t("departmentUsage.columns.maxSeats"),
                  ].map((h) => (
                    <th key={h} className="px-3 py-2 text-[11px] font-semibold text-txt-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {usage.isLoading && <DepartmentUsageSkeletonRows />}
                {usage.isError && (
                  <tr><td colSpan={4} className="px-3 py-8 text-center text-xs text-signal-400">{t("departmentUsage.errors.generic")}</td></tr>
                )}
                {!usage.isLoading && !usage.isError && rows.map((row) => (
                  <tr key={row.departmentId} className="border-b border-border last:border-b-0 hover:bg-ink-300/40 transition-colors">
                    <td className="font-semibold px-3 py-3 text-xs text-txt-1 whitespace-nowrap">{row.departmentName}</td>
                    <td className="px-3 py-3 text-xs text-txt-3 whitespace-nowrap">{row.activeStudentCount}</td>
                    <td className="px-3 py-3 text-xs text-txt-3 whitespace-nowrap">
                      {row.maxStorageBytes != null ? formatBytes(row.maxStorageBytes) : t("departmentUsage.noQuota")}
                    </td>
                    <td className="px-3 py-3 text-xs text-txt-3 whitespace-nowrap">
                      {row.maxLicenseSeats ?? t("departmentUsage.noQuota")}
                    </td>
                  </tr>
                ))}
                {!usage.isLoading && !usage.isError && rows.length === 0 && (
                  <tr><td colSpan={4} className="px-3 py-8 text-center text-xs text-txt-4">{t("departmentUsage.empty")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-txt-4">{t("departmentUsage.studentCountCaveat")}</p>
      </section>
    </div>
  );
}
