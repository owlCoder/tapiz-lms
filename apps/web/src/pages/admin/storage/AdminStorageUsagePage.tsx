import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BarChart, Button, Database, Edit, EmptyState, Server } from "@stative/ui";
import {
  StoragePanel,
  StorageProviderLimitDialog,
  StorageTrendChart,
  UsageRow,
  formatBytes,
  useStorageProviderUsage,
  useStorageStatistics,
} from "../../../features/storage-admin";
import { env } from "../../../lib/env";
import { FileStorageNotice } from "../../../shared/components/shared/FileStorageNotice";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { StatTiles } from "../../../shared/components/ui/StatTiles";

export default function AdminStorageUsagePage() {
  const { t } = useTranslation("storageAdmin");
  const providerId = env.storageDefaultProviderId;
  const { usage, setLimit } = useStorageProviderUsage(providerId);
  const [editing, setEditing] = useState(false);

  const data = usage.data;
  const warnAt = data?.softThresholdPct ?? 90;
  const count = (value: number | null | undefined) => (value != null ? value.toLocaleString() : t("provider.noLimit"));
  const meters = data
    ? [
        {
          key: "storage",
          value: `${formatBytes(data.storage.usedBytes)} / ${data.storage.limitBytes != null ? formatBytes(data.storage.limitBytes) : t("provider.noLimit")}`,
          percent: data.storage.usedPct,
        },
        { key: "classAOps", value: `${count(data.classAOps.used)} / ${count(data.classAOps.limit)}`, percent: data.classAOps.usedPct },
        { key: "classBOps", value: `${count(data.classBOps.used)} / ${count(data.classBOps.limit)}`, percent: data.classBOps.usedPct },
      ]
    : [];
  const breakdown = data?.breakdown ?? [];
  const statistics = useStorageStatistics();
  const topScopes = statistics.data?.topScopes ?? [];
  const trend = statistics.data?.trend ?? [];

  return (
    <div className="flex min-w-0 flex-col gap-3 pb-6">
      <ScreenTitle title={t("provider.title")} subtitle={data?.period ? t("provider.subtitle", { period: data.period }) : undefined}>
        <Button icon={<Edit size={14} />} disabled={!data} onClick={() => setEditing(true)}>{t("provider.actions.editLimits")}</Button>
      </ScreenTitle>
      <FileStorageNotice />

      {usage.isError && statistics.isError ? (
        <div data-help="usage">
          <EmptyState icon={<Server />} title={t("shared.unavailable")} description={t("shared.unavailableHint")} />
        </div>
      ) : (
        <>
          {statistics.data && (
            <StatTiles
              items={[
                { label: t("statistics.kpi.totalFiles"), value: statistics.data.totalFiles },
                { label: t("statistics.kpi.totalBytes"), value: formatBytes(statistics.data.totalBytes) },
                { label: t("statistics.kpi.totalObjects"), value: statistics.data.totalObjects, hint: t("statistics.kpi.totalObjectsSub") },
                { label: t("statistics.kpi.dedupRatio"), value: `${statistics.data.dedupRatio.toFixed(2)}×`, hint: t("statistics.kpi.dedupRatioSub") },
              ]}
            />
          )}

          <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
            <div className="flex min-w-0 flex-col gap-3">
              <StoragePanel help="usage" title={t("provider.overviewSection")} icon={<Server size={16} />} loading={usage.isLoading} failed={usage.isError} empty={!data} emptyTitle={t("provider.breakdownEmpty")}>
                {meters.map((meter) => (
                  <UsageRow key={meter.key} title={t(`provider.metrics.${meter.key}`)} value={meter.value} percent={meter.percent ?? 0} warnAt={warnAt} />
                ))}
              </StoragePanel>
              <p className="px-1 text-xs text-txt-3">{t("provider.thresholdNote", { pct: warnAt })} {t("statistics.purgeNote")}</p>
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              <StoragePanel help="faculties" title={t("provider.breakdownSection")} icon={<Database size={16} />} count={breakdown.length} loading={usage.isLoading} failed={usage.isError} empty={breakdown.length === 0} emptyTitle={t("provider.breakdownEmpty")}>
                {breakdown.map((item) => (
                  <UsageRow key={item.scope} title={item.scope} value={formatBytes(item.usedBytes)} percent={item.pctOfProviderStorage} warnAt={101} detail={t("shared.fileCount", { count: item.fileCount })} />
                ))}
              </StoragePanel>
              <StoragePanel help="scopes" title={t("statistics.topScopesSection")} icon={<Database size={16} />} count={topScopes.length} loading={statistics.isLoading} failed={statistics.isError} empty={topScopes.length === 0} emptyTitle={t("statistics.empty")}>
                {topScopes.map((item) => (
                  <UsageRow key={item.scope} title={item.scope} value={formatBytes(item.usedBytes)} detail={t("shared.fileCount", { count: item.fileCount })} />
                ))}
              </StoragePanel>
            </div>

            <StoragePanel help="trend" title={t("statistics.trendSection")} icon={<BarChart size={16} />} loading={statistics.isLoading} failed={statistics.isError} empty={trend.length === 0} emptyTitle={t("statistics.empty")}>
              <StorageTrendChart days={trend} />
            </StoragePanel>
          </div>
        </>
      )}

      {editing && data && (
        <StorageProviderLimitDialog
          providerId={providerId}
          usage={data}
          saving={setLimit.isPending}
          failed={setLimit.isError}
          onClose={() => setEditing(false)}
          onSave={(payload) => setLimit.mutate(payload, { onSuccess: () => setEditing(false) })}
        />
      )}
    </div>
  );
}
