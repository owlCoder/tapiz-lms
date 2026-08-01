import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { DataTable, BarChart, Database, HardDrive, Layers, type Column } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { SectionHeader } from "../../../features/dashboard";
import { useStorageStatistics, formatBytes, Sparkline } from "../../../features/storage-admin";
import { AdminKpiCard, InfoBanner } from "../../../features/admin";
import type { StorageStatisticsTopScope, StorageStatisticsTrendPoint } from "@tapizlabs/sdk/contracts";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

export default function AdminStorageStatisticsPage() {
  const { t } = useTranslation("storageAdmin");
  const { data, isLoading } = useStorageStatistics();

  // Chronological (oldest -> newest) trend series for the sparklines on the
  // two KPI cards backed by real time-series data (bytesAdded / filesAdded).
  const trendAsc = [...(data?.trend ?? [])].reverse();
  const bytesTrend = trendAsc.map((p) => p.bytesAdded);
  const filesTrend = trendAsc.map((p) => p.filesAdded);

  const topScopeColumns: Column<StorageStatisticsTopScope>[] = [
    { id: "scope", header: t("statistics.columns.scope"), className: "font-mono", cell: (s) => <span className="text-txt-1">{s.scope}</span> },
    { id: "usedBytes", header: t("statistics.columns.usedBytes"), cell: (s) => <span className="text-txt-3">{formatBytes(s.usedBytes)}</span> },
    { id: "fileCount", header: t("statistics.columns.fileCount"), cell: (s) => <span className="text-txt-3">{s.fileCount}</span> },
  ];

  const trendColumns: Column<StorageStatisticsTrendPoint>[] = [
    { id: "date", header: t("statistics.columns.date"), cell: (p) => <span className="text-txt-1">{p.date}</span> },
    { id: "bytesAdded", header: t("statistics.columns.bytesAdded"), cell: (p) => <span className="text-txt-3">{formatBytes(p.bytesAdded)}</span> },
    { id: "filesAdded", header: t("statistics.columns.filesAdded"), cell: (p) => <span className="text-txt-3">{p.filesAdded}</span> },
  ];

  if (isLoading) return <PageLoadingState />;

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<BarChart size={18} />}
        title={t("statistics.title")}
        subtitle={t("statistics.subtitle")}
        aside={<InfoBanner text={t("statistics.purgeNote")} />}
      />

      <section>
        <SectionHeader title={t("statistics.overviewSection")} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <>
              <div className="bg-ink-200">
                <AdminKpiCard
                  label={t("statistics.kpi.totalFiles")}
                  value={String(data?.totalFiles ?? 0)}
                  icon={<Layers size={16} />}
                />
                <div className="h-6 px-4.5 pb-3 -mt-1">
                  {filesTrend.length > 1 && <Sparkline values={filesTrend} className="h-6" />}
                </div>
              </div>
              <div className="bg-ink-200">
                <AdminKpiCard
                  label={t("statistics.kpi.totalBytes")}
                  value={formatBytes(data?.totalBytes)}
                  icon={<HardDrive size={16} />}
                />
                <div className="h-6 px-4.5 pb-3 -mt-1">
                  {bytesTrend.length > 1 && <Sparkline values={bytesTrend} className="h-6" />}
                </div>
              </div>
              <div className="bg-ink-200">
                <AdminKpiCard
                  label={t("statistics.kpi.totalObjects")}
                  value={String(data?.totalObjects ?? 0)}
                  sub={t("statistics.kpi.totalObjectsSub")}
                  icon={<Database size={16} />}
                />
                <div className="h-6 px-4.5 pb-3 -mt-1" />
              </div>
              <div className="bg-ink-200">
                <AdminKpiCard
                  label={t("statistics.kpi.dedupRatio")}
                  value={`${(data?.dedupRatio ?? 0).toFixed(2)}×`}
                  sub={t("statistics.kpi.dedupRatioSub")}
                  icon={<BarChart size={16} />}
                />
                <div className="h-6 px-4.5 pb-3 -mt-1" />
              </div>
          </>
        </div>
      </section>

      <section>
        <SectionHeader title={t("statistics.topScopesSection")} />
        <div className="mt-4">
          <DataTable
            data={data?.topScopes ?? []}
            columns={topScopeColumns}
            rowKey={(s) => s.scope}
            emptyState={<TableEmptyState surface={false} size="compact" glyph="building" message={t("statistics.empty")} />}
          />
        </div>
      </section>

      <section>
        <SectionHeader title={t("statistics.trendSection")} />
        <div className="mt-4">
          <DataTable
            data={data?.trend ?? []}
            columns={trendColumns}
            rowKey={(p) => p.date}
            emptyState={<TableEmptyState surface={false} size="compact" glyph="billing" message={t("statistics.empty")} />}
          />
        </div>
      </section>
    </div>
  );
}
