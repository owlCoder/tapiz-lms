import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { CreditCard, HardDrive, Book, Progress, Surface } from "@tapizlabs/ui";
import { InfoBanner } from "../../features/admin";
import { SectionHeader, TileDoodle } from "../../features/dashboard";
import { useBillingCostSummary, formatMinor } from "../../features/billing";
import { formatBytes } from "../../features/storage-admin";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

function usageTone(usedPct: number): "accent" | "warning" | "danger" {
  if (usedPct >= 100) return "danger";
  if (usedPct >= 80) return "warning";
  return "accent";
}

function usedPctOf(used: number, quota: number | null): number {
  if (quota == null) return 0;
  if (quota <= 0) return 100;
  return (used / quota) * 100;
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: ReactElement<{ size?: number }> }) {
  return (
    <Surface radius="xl" padding="md" className="relative isolate overflow-hidden border-border/60 shadow-sm">
      <TileDoodle icon={icon} />
      <div className="font-display text-2xl font-bold text-txt-1">{value}</div>
      <div className="mt-1 text-xs font-semibold text-txt-3">{label}</div>
    </Surface>
  );
}

function UsageMeter({
  label, used, quota, usedLabel, quotaLabel,
}: {
  label: string;
  used: number;
  quota: number | null;
  usedLabel: string;
  quotaLabel: string;
}) {
  const { t } = useTranslation("admin");
  const pct = usedPctOf(used, quota);
  return (
    <div className="border-b border-border/60 last:border-b-0 py-3">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-txt-1">{label}</span>
        <span className="text-xs text-txt-4">
          {usedLabel} / {quota != null ? quotaLabel : t("fm.costDashboard.unlimited")}
        </span>
      </div>
      <div className="mt-2">
        <Progress value={pct} max={100} tone={usageTone(pct)} />
      </div>
    </div>
  );
}

export default function FMCostDashboardPage() {
  const { t } = useTranslation("admin");
  const { data, isLoading, isError } = useBillingCostSummary();

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<CreditCard size={18} />}
        title={t("fm.costDashboard.title")}
        subtitle={t("fm.costDashboard.subtitle")}
        aside={<InfoBanner text={t("fm.costDashboard.info")} />}
      />

      <section>
        <SectionHeader title={t("fm.costDashboard.overviewTitle")} />

        {isLoading && <PageLoadingState />}
        {isError && <p className="mt-4 text-sm text-signal-400">{t("fm.costDashboard.errors.generic")}</p>}

        {data && (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <StatCard
                label={t("fm.costDashboard.planPrice")}
                value={`${formatMinor(data.planPrice.amountMinor, data.planPrice.currency)} / ${t("fm.costDashboard.perMonth")}`}
                icon={<CreditCard />}
              />
              <StatCard
                label={t("fm.costDashboard.storageUsed")}
                value={formatBytes(data.storageBytesUsed)}
                icon={<HardDrive />}
              />
              <StatCard
                label={t("fm.costDashboard.seatsUsed")}
                value={String(data.seatsUsed)}
                icon={<Book />}
              />
            </div>

            <Surface radius="xl" padding="none" className="mt-4 px-4 border-border/60 shadow-sm">
              <UsageMeter
                label={t("fm.costDashboard.storageMeter")}
                used={data.storageBytesUsed}
                quota={data.storageBytesQuota}
                usedLabel={formatBytes(data.storageBytesUsed)}
                quotaLabel={data.storageBytesQuota != null ? formatBytes(data.storageBytesQuota) : ""}
              />
              <UsageMeter
                label={t("fm.costDashboard.seatsMeter")}
                used={data.seatsUsed}
                quota={data.seatsQuota}
                usedLabel={String(data.seatsUsed)}
                quotaLabel={data.seatsQuota != null ? String(data.seatsQuota) : ""}
              />
            </Surface>

            <p className="mt-3 text-xs text-txt-4">{t("fm.costDashboard.caveat")}</p>
          </>
        )}
      </section>
    </div>
  );
}
