import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, SidePanel, PageHeader, FormError, Edit, Grid, Check, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { usePlanAdmin } from "../../features/plan/hooks/usePlanAdmin";
import { FALLBACK_PLAN_CATALOG } from "../../features/plan/models/planConfig";
import type { PlanDefinitionDto, UpdatePlanDefinitionPayload } from "@tapizlabs/sdk/contracts";

const ALL_FEATURES = FALLBACK_PLAN_CATALOG.features;

interface EditState {
  plan: PlanDefinitionDto;
  label: string;
  features: string[];
  maxSubjects: string;
  maxStorageMb: string;
}

const BYTES_PER_MB = 1024 * 1024;

function formatStorageBytes(bytes: number | null, unlimitedLabel: string): string {
  if (bytes == null) return unlimitedLabel;
  if (bytes >= 1024 * BYTES_PER_MB) return `${(bytes / (1024 * BYTES_PER_MB)).toFixed(1).replace(/\.0$/, "")} GB`;
  return `${Math.round(bytes / BYTES_PER_MB)} MB`;
}

const FEATURE_WIDTHS = ["w-12", "w-18", "w-14", "w-16", "w-12"] as const;

function PlanTableSkeleton() {
  return (
    <div className="rounded-lg mt-4 border border-border bg-ink-200">
      <div className="bg-ink-300 border-b border-border px-3 py-2 flex gap-6">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="border-b border-border last:border-b-0 px-3 py-4 flex items-center gap-6">
          <Skeleton className="h-4 w-20 shrink-0" />
          <Skeleton className="h-4 w-16 shrink-0" />
          <div className="flex flex-wrap gap-1 flex-1">
            {FEATURE_WIDTHS.map((w, j) => (
              <Skeleton key={j} className={`h-5 ${w}`} />
            ))}
          </div>
          <Skeleton className="h-4 w-20 shrink-0" />
          <Skeleton className="h-7 w-16 shrink-0 rounded" />
        </div>
      ))}
    </div>
  );
}

export default function AdminPlansPage() {
  const { t } = useTranslation("admin");
  const { plans, update } = usePlanAdmin();
  const [editing, setEditing] = useState<EditState | null>(null);

  function openEdit(plan: PlanDefinitionDto) {
    setEditing({
      plan,
      label: plan.label,
      features: plan.features,
      maxSubjects: plan.maxSubjects != null ? String(plan.maxSubjects) : "",
      maxStorageMb: plan.maxStorageBytes != null ? String(Math.round(plan.maxStorageBytes / BYTES_PER_MB)) : "",
    });
  }

  function toggleFeature(key: string) {
    if (!editing) return;
    const isAll = key === "*";
    if (isAll) {
      setEditing((s) => s && { ...s, features: s.features.includes("*") ? [] : ["*"] });
    } else {
      setEditing((s) => {
        if (!s) return s;
        const without = s.features.filter((f) => f !== "*");
        const next = without.includes(key) ? without.filter((f) => f !== key) : [...without, key];
        return { ...s, features: next };
      });
    }
  }

  function handleSave() {
    if (!editing) return;
    const storageMb = editing.maxStorageMb.trim() === "" ? null : parseInt(editing.maxStorageMb, 10) || null;
    const payload: UpdatePlanDefinitionPayload = {
      label: editing.label.trim() || undefined,
      features: editing.features,
      maxSubjects: editing.maxSubjects.trim() === "" ? null : parseInt(editing.maxSubjects, 10) || null,
      maxStorageBytes: storageMb != null ? storageMb * BYTES_PER_MB : null,
    };
    update.mutate({ id: editing.plan.id, payload }, {
      onSuccess: () => setEditing(null),
    });
  }

  return (
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<Grid size={18} />}
          title={t("plans.title")}
          subtitle={t("plans.subtitle")}
        />

        <InfoBanner text={t("plans.info")} />

        <section>
          <SectionHeader num="01" title={t("plans.title")} />

          {plans.isLoading ? (
            <PlanTableSkeleton />
          ) : (
            <div className="rounded-lg mt-4 max-w-full overflow-hidden border border-border bg-ink-200">
            <div className="overflow-x-auto">
              <table className="min-w-160 w-full text-left border-collapse">
                <thead className="bg-ink-300 border-b border-border">
                  <tr>
                    {[
                      t("plans.columns.name"),
                      t("plans.columns.label"),
                      t("plans.columns.features"),
                      t("plans.columns.maxSubjects"),
                      t("plans.columns.maxStorage"),
                      t("plans.columns.actions"),
                    ].map((h) => (
                      <th key={h} className="px-3 py-2 text-[11px] font-semibold text-txt-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(plans.data ?? []).map((plan) => (
                    <tr key={plan.id} className="border-b border-border last:border-b-0 hover:bg-ink-300/40 transition-colors">
                      <td className="font-semibold px-3 py-3 text-xs text-txt-1 whitespace-nowrap">{plan.name}</td>
                      <td className="px-3 py-3 text-sm font-medium text-txt-1 whitespace-nowrap">{plan.label}</td>
                      <td className="px-3 py-3 max-w-xs">
                        <div className="flex flex-wrap gap-1">
                          {plan.features.includes("*") ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-signal-400/15 text-signal-400 border border-signal-400/30">
                              <Check size={10} />
                              {t("plans.features.all")}
                            </span>
                          ) : plan.features.map((f) => (
                            <span key={f} className="px-2 py-0.5 rounded text-[11px] font-semibold bg-ink-400/60 text-txt-2 border border-border">
                              {t(`plans.features.${f}`, { defaultValue: f })}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs text-txt-3 whitespace-nowrap">
                        {plan.maxSubjects != null ? plan.maxSubjects : t("plans.unlimited")}
                      </td>
                      <td className="px-3 py-3 text-xs text-txt-3 whitespace-nowrap">
                        {formatStorageBytes(plan.maxStorageBytes, t("plans.unlimited"))}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Button variant="secondary" size="sm" onClick={() => openEdit(plan)} icon={<Edit size={13} />}>
                          {t("shared.actions.edit")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {(plans.data ?? []).length === 0 && (
                    <tr><td colSpan={6} className="px-3 py-8 text-center text-xs text-txt-4">{t("plans.empty")}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            </div>
          )}
        </section>

        {editing && (
          <SidePanel
            isOpen
            onClose={() => setEditing(null)}
            title={`${t("plans.editTitle")} · ${editing.plan.name}`}
            subtitle={t("plans.subtitle")}
            icon={<Grid size={18} />}
            closeLabel={t("plans.cancel")}
            footer={
              <div className="flex gap-2">
                <Button fullWidth onClick={handleSave} loading={update.isPending} icon={<Check size={14} />}>
                  {t("plans.save")}
                </Button>
                <Button variant="secondary" fullWidth onClick={() => setEditing(null)} icon={<X size={14} />}>
                  {t("plans.cancel")}
                </Button>
              </div>
            }
          >
            <div className="space-y-5">
              <div>
                <label className="block text-[11px] font-semibold text-txt-4 mb-1.5">
                  {t("plans.labelField")}
                </label>
                <input
                  className={inputClass}
                  value={editing.label}
                  onChange={(e) => setEditing((s) => s && { ...s, label: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-txt-4 mb-1.5">
                  {t("plans.maxSubjectsField")}
                </label>
                <input
                  type="number"
                  min={1}
                  className={inputClass}
                  value={editing.maxSubjects}
                  placeholder={t("plans.unlimited")}
                  onChange={(e) => setEditing((s) => s && { ...s, maxSubjects: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-txt-4 mb-1.5">
                  {t("plans.maxStorageField")}
                </label>
                <input
                  type="number"
                  min={1}
                  className={inputClass}
                  value={editing.maxStorageMb}
                  placeholder={t("plans.unlimited")}
                  onChange={(e) => setEditing((s) => s && { ...s, maxStorageMb: e.target.value })}
                />
              </div>

              <div>
                <div className="text-[11px] font-semibold text-txt-4 mb-2">
                  {t("plans.featureSection")}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1 gap-x-3 border border-border bg-ink-300/40 rounded p-3">
                  <label className="flex items-center gap-2 cursor-pointer py-1 px-2 rounded hover:bg-ink-300 transition-colors col-span-full border-b border-border pb-2 mb-1">
                    <input
                      type="checkbox"
                      checked={editing.features.includes("*")}
                      onChange={() => toggleFeature("*")}
                      className="accent-signal-400"
                    />
                    <span className="text-[12px] font-semibold text-signal-400">{t("plans.features.all")}</span>
                  </label>
                  {ALL_FEATURES.map((f) => (
                    <label key={f} className="flex items-center gap-2 cursor-pointer py-1 px-2 rounded hover:bg-ink-300 transition-colors">
                      <input
                        type="checkbox"
                        disabled={editing.features.includes("*")}
                        checked={editing.features.includes("*") || editing.features.includes(f)}
                        onChange={() => toggleFeature(f)}
                        className="accent-primary-300"
                      />
                      <span className="text-[12px] text-txt-2">
                        {t(`plans.features.${f}`, { defaultValue: f })}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {update.isError && <FormError message={t("plans.toastUpdateError")} />}
            </div>
          </SidePanel>
        )}
      </div>
  );
}
