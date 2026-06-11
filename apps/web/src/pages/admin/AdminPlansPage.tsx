import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, BaseModal, PageHeader, FormError } from "@tapizlabs/ui";
import Layout from "../../shared/components/layout/UILayout";
import { SectionHeader } from "../../features/dashboard";
import { InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { usePlanAdmin } from "../../features/plan/hooks/usePlanAdmin";
import { FALLBACK_PLAN_CATALOG } from "../../features/plan/models/planConfig";
import type { PlanDefinitionDto, UpdatePlanDefinitionPayload } from "@tapizlabs/sdk/contracts";

const ALL_FEATURES = FALLBACK_PLAN_CATALOG.features;

interface EditState {
  plan: PlanDefinitionDto;
  label: string;
  features: string[];
  maxSubjects: string;
}

function PlanIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 21V9" />
    </svg>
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
    const payload: UpdatePlanDefinitionPayload = {
      label: editing.label.trim() || undefined,
      features: editing.features,
      maxSubjects: editing.maxSubjects.trim() === "" ? null : parseInt(editing.maxSubjects, 10) || null,
    };
    update.mutate({ id: editing.plan.id, payload }, {
      onSuccess: () => setEditing(null),
    });
  }

  return (
    <Layout wide>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<PlanIcon size={18} />}
          title={t("plans.title")}
          subtitle={t("plans.subtitle")}
        />

        <InfoBanner text={t("plans.info")} />

        <section>
          <SectionHeader num="01" title={t("plans.title")} />
          <div className="mt-4 max-w-full overflow-x-auto border border-border bg-ink-200">
            <table className="min-w-160 w-full text-left border-collapse">
              <thead className="bg-ink-300 border-b border-border">
                <tr>
                  {[
                    t("plans.columns.name"),
                    t("plans.columns.label"),
                    t("plans.columns.features"),
                    t("plans.columns.maxSubjects"),
                    t("plans.columns.actions"),
                  ].map((h) => (
                    <th key={h} className="px-3 py-2 font-mono text-[10px] uppercase tracking-[.14em] text-txt-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plans.isLoading ? (
                  <tr><td colSpan={5} className="px-3 py-8 text-center font-mono text-xs text-txt-4">{t("plans.loading")}</td></tr>
                ) : (plans.data ?? []).map((plan) => (
                  <tr key={plan.id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-3 font-mono text-xs text-txt-1 uppercase">{plan.name}</td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-2">{plan.label}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {plan.features.includes("*") ? (
                          <span className="px-1.5 py-0.5 font-mono text-[9px] uppercase bg-signal-400/20 text-signal-400 border border-signal-400/30">
                            {t("plans.features.all")}
                          </span>
                        ) : plan.features.map((f) => (
                          <span key={f} className="px-1.5 py-0.5 font-mono text-[9px] uppercase bg-ink-300 text-txt-3 border border-border">
                            {t(`plans.features.${f}`, { defaultValue: f })}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-3">
                      {plan.maxSubjects != null ? plan.maxSubjects : t("plans.unlimited")}
                    </td>
                    <td className="px-3 py-3">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(plan)}>
                        {t("shared.actions.edit")}
                      </Button>
                    </td>
                  </tr>
                ))}
                {!plans.isLoading && (plans.data ?? []).length === 0 && (
                  <tr><td colSpan={5} className="px-3 py-8 text-center font-mono text-xs text-txt-4">{t("plans.empty")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {editing && (
          <BaseModal
            isOpen
            onClose={() => setEditing(null)}
            title={`${t("plans.editTitle")} · ${editing.plan.name}`}
          >
            <div className="space-y-4 min-w-80">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[.14em] text-txt-4 mb-1">
                  {t("plans.labelField")}
                </label>
                <input
                  className={inputClass}
                  value={editing.label}
                  onChange={(e) => setEditing((s) => s && { ...s, label: e.target.value })}
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[.14em] text-txt-4 mb-1">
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
                <div className="font-mono text-[10px] uppercase tracking-[.14em] text-txt-4 mb-2">
                  {t("plans.featureSection")}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center gap-2 font-mono text-[10px] text-txt-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.features.includes("*")}
                      onChange={() => toggleFeature("*")}
                    />
                    {t("plans.features.all")}
                  </label>
                  {ALL_FEATURES.map((f) => (
                    <label key={f} className="flex items-center gap-2 font-mono text-[10px] text-txt-3 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={editing.features.includes("*")}
                        checked={editing.features.includes("*") || editing.features.includes(f)}
                        onChange={() => toggleFeature(f)}
                      />
                      {t(`plans.features.${f}`, { defaultValue: f })}
                    </label>
                  ))}
                </div>
              </div>

              {update.isError && <FormError message={t("plans.toastUpdateError")} />}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setEditing(null)}>
                  {t("plans.cancel")}
                </Button>
                <Button variant="primary" onClick={handleSave} loading={update.isPending}>
                  {t("plans.save")}
                </Button>
              </div>
            </div>
          </BaseModal>
        )}
      </div>
    </Layout>
  );
}
