import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { DataTable, Progress, Button, Server, Edit, Skeleton, type Column } from "@tapizlabs/ui";
import { SectionHeader } from "../../../features/dashboard";
import { useStorageProviderUsage, StorageProviderLimitPanel, formatBytes } from "../../../features/storage-admin";
import type { StorageProviderScopeBreakdownEntry } from "../../../features/storage-admin";
import { env } from "../../../lib/env";

function meterTone(usedPct: number | null, softThresholdPct: number): "accent" | "warning" | "danger" {
  if (usedPct == null) return "accent";
  if (usedPct >= 100) return "danger";
  if (usedPct >= softThresholdPct) return "warning";
  return "accent";
}

export default function AdminStorageProviderPage() {
  const { t } = useTranslation("storageAdmin");
  const [providerId] = useState(env.storageDefaultProviderId);
  const { usage, setLimit } = useStorageProviderUsage(providerId);
  const [editing, setEditing] = useState(false);

  const data = usage.data;
  const softThresholdPct = data?.softThresholdPct ?? 90;

  const breakdownColumns: Column<StorageProviderScopeBreakdownEntry>[] = [
    { id: "scope", header: t("provider.columns.scope"), className: "font-mono", cell: (s) => <span className="text-txt-1">{s.scope}</span> },
    { id: "usedBytes", header: t("provider.columns.usedBytes"), cell: (s) => <span className="text-txt-3">{formatBytes(s.usedBytes)}</span> },
    { id: "fileCount", header: t("provider.columns.fileCount"), cell: (s) => <span className="text-txt-3">{s.fileCount}</span> },
    {
      id: "pct",
      header: t("provider.columns.pctOfTotal"),
      cell: (s) => <span className="text-txt-3">{s.pctOfProviderStorage != null ? `${s.pctOfProviderStorage}%` : "-"}</span>,
    },
  ];

  return (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<Server size={18} />}
          title={t("provider.title")}
          subtitle={t("provider.subtitle", { period: data?.period ?? "" })}
          actions={
            <Button variant="primary" icon={<Edit size={14} />} onClick={() => setEditing(true)}>
              {t("provider.actions.editLimits")}
            </Button>
          }
        />

        <section>
          <SectionHeader num="01" title={t("provider.overviewSection")} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
            {usage.isLoading ? (
              [0, 1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-border/70 bg-ink-200 p-4.5 space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-3 w-32" />
                </div>
              ))
            ) : (
              <>
                <div className="rounded-xl border border-border/70 bg-ink-200 p-4.5 space-y-2">
                  <div className="text-2xs font-semibold text-txt-3">{t("provider.metrics.storage")}</div>
                  <Progress value={data?.storage.usedPct ?? 0} max={100} tone={meterTone(data?.storage.usedPct ?? null, softThresholdPct)} />
                  <div className="text-2xs text-txt-4">
                    {formatBytes(data?.storage.usedBytes)} / {data?.storage.limitBytes != null ? formatBytes(data.storage.limitBytes) : t("provider.noLimit")}
                    {data?.storage.usedPct != null ? ` · ${data.storage.usedPct}%` : ""}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-ink-200 p-4.5 space-y-2">
                  <div className="text-2xs font-semibold text-txt-3">{t("provider.metrics.classAOps")}</div>
                  <Progress value={data?.classAOps.usedPct ?? 0} max={100} tone={meterTone(data?.classAOps.usedPct ?? null, softThresholdPct)} />
                  <div className="text-2xs text-txt-4">
                    {(data?.classAOps.used ?? 0).toLocaleString()} / {data?.classAOps.limit != null ? data.classAOps.limit.toLocaleString() : t("provider.noLimit")}
                    {data?.classAOps.usedPct != null ? ` · ${data.classAOps.usedPct}%` : ""}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-ink-200 p-4.5 space-y-2">
                  <div className="text-2xs font-semibold text-txt-3">{t("provider.metrics.classBOps")}</div>
                  <Progress value={data?.classBOps.usedPct ?? 0} max={100} tone={meterTone(data?.classBOps.usedPct ?? null, softThresholdPct)} />
                  <div className="text-2xs text-txt-4">
                    {(data?.classBOps.used ?? 0).toLocaleString()} / {data?.classBOps.limit != null ? data.classBOps.limit.toLocaleString() : t("provider.noLimit")}
                    {data?.classBOps.usedPct != null ? ` · ${data.classBOps.usedPct}%` : ""}
                  </div>
                </div>
              </>
            )}
          </div>
          <p className="mt-3 text-2xs text-txt-4">{t("provider.thresholdNote", { pct: softThresholdPct })}</p>
        </section>

        <section>
          <SectionHeader num="02" title={t("provider.breakdownSection")} />
          <div className="mt-4">
            <DataTable
              data={data?.breakdown ?? []}
              columns={breakdownColumns}
              rowKey={(s) => s.scope}
              isLoading={usage.isLoading}
              emptyState={t("provider.breakdownEmpty")}
            />
          </div>
        </section>
      </div>

      {/* Mounted only while open: the panel seeds its form state from `data` in `useState`
          initializers, which run once. Rendering it before the usage query resolved froze the
          form empty, and saving that empty form cleared the provider's configured limits. */}
      {editing && (
        <StorageProviderLimitPanel
          providerId={providerId}
          usage={data}
          isOpen
          isSaving={setLimit.isPending}
          isError={setLimit.isError}
          onClose={() => setEditing(false)}
          onSave={(payload) => setLimit.mutate(payload, { onSuccess: () => setEditing(false) })}
        />
      )}
    </>
  );
}
