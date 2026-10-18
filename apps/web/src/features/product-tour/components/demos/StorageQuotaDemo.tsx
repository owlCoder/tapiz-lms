import { useState } from "react";
import { Surface } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockStorageOverview } from "../../models/mockStorageUsage";

export function StorageQuotaDemo() {
  const { t } = useNamespace("productTour");
  const [overview] = useState(() => buildMockStorageOverview(t));
  const [activeId, setActiveId] = useState<string | null>(null);

  const usedGb = overview.buckets.reduce((sum, bucket) => sum + bucket.usedGb, 0);
  const usedPct = Math.round((usedGb / overview.quotaGb) * 100);

  return (
    <div className="flex flex-col gap-4">
      <Surface radius="lg" padding="lg" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-txt-1">{t("demoLabels.storageTitle")}</span>
          <span className="text-xs font-semibold text-txt-3">
            {t("demoLabels.storageUsed", { used: usedGb.toFixed(1), quota: overview.quotaGb, pct: usedPct })}
          </span>
        </div>

        <span className="lp-tour-progress-track" aria-hidden="true">
          <span className="lp-tour-progress-fill" style={{ width: `${usedPct}%` }} />
        </span>
      </Surface>

      <div className="grid gap-2 sm:grid-cols-2">
        {overview.buckets.map((bucket) => {
          const sharePct = Math.round((bucket.usedGb / usedGb) * 100);
          const isActive = bucket.id === activeId;

          return (
            <button
              key={bucket.id}
              type="button"
              onClick={() => setActiveId(isActive ? null : bucket.id)}
              aria-pressed={isActive}
              className={`rounded-xl border p-3 text-left transition-colors ${
                isActive
                  ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)"
                  : "border-border/55 bg-ink-200/75 hover:bg-ink-100/40"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-medium text-txt-2">{bucket.label}</span>
                <span className="shrink-0 text-sm font-semibold text-txt-1">{bucket.usedGb.toFixed(1)} GB</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
                <div
                  className="h-1.5 rounded-full bg-primary-300 transition-all duration-700"
                  style={{ width: `${sharePct}%` }}
                />
              </div>
              <p className="mt-1.5 text-2xs text-txt-4">{t("demoLabels.storageShare", { pct: sharePct })}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
