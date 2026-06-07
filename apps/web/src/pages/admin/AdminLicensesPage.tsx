import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionMenu, ArrowRight, Ban, Button, CalendarMonth, CheckCircle, Copy, Gear, Mail, PageHeader } from "@tapizlabs/ui";
import Layout from "../../shared/components/layout/UILayout";
import { AdminSearchInput, Field, InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useLicenses, type IssueLicensePayload, type LicenseDto } from "../../features/license";
import type { PlanType } from "../../features/plan";
import { LicenseIcon } from "../../features/license/components/LicenseIcon";

function formatDate(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

function StatusBadge({ status }: { status: LicenseDto["status"] }) {
  const { t } = useTranslation("admin");
  const tone = status === "active"
    ? "border-good/40 bg-good/10 text-good"
    : status === "revoked"
      ? "border-danger/40 bg-danger/10 text-danger"
      : "border-border text-txt-3";

  return (
    <span className={`inline-flex items-center px-2 py-1 font-mono text-[9px] uppercase tracking-[.12em] border ${tone}`}>
      {t(`licenses.statuses.${status}`, { defaultValue: status })}
    </span>
  );
}

export default function AdminLicensesPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const licenses = useLicenses();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<IssueLicensePayload>({ plan: "pro", durationDays: 365, isTrial: false, sendEmail: false });
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return licenses.data ?? [];
    return (licenses.data ?? []).filter((l) => [l.key, l.issuedToEmail, l.plan, l.status, l.discountNote].some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [licenses.data, search]);

  const issue = () => licenses.issue.mutate(form);
  const setPlan = (plan: PlanType) => setForm((f) => ({ ...f, plan }));

  return (
    <Layout wide>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<LicenseIcon size={18} />}
          title={t("licenses.title")}
          subtitle={t("licenses.subtitle", { count: licenses.data?.length ?? 0 })}
        />

        <InfoBanner text={t("licenses.info")} />

        <section className="min-w-0 border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4 sm:p-5 space-y-4 animate-fade-in-up">
          <SectionHeader num="+" title={t("licenses.issueSection")} />
          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.1fr)_180px_minmax(0,1fr)_minmax(0,1fr)]">
            <Field label={t("licenses.form.plan")}>
              <select value={form.plan} onChange={(e) => setPlan(e.target.value as PlanType)} className={inputClass}>
                <option value="starter">{t("shared.plans.starter")}</option>
                <option value="pro">{t("shared.plans.pro")}</option>
                <option value="institution">{t("shared.plans.institution")}</option>
              </select>
            </Field>
            <Field label={form.isTrial ? t("licenses.form.trialDays") : t("licenses.form.durationDays")}>
              <input
                type="number"
                min={1}
                value={form.isTrial ? form.trialDays ?? 7 : form.durationDays ?? 365}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm((f) => f.isTrial ? { ...f, trialDays: n } : { ...f, durationDays: n });
                }}
                className={inputClass}
              />
            </Field>
            <Field label={t("licenses.form.email")}>
              <input
                value={form.issuedToEmail ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, issuedToEmail: e.target.value || null }))}
                placeholder={t("licenses.form.emailPlaceholder")}
                className={inputClass}
              />
            </Field>
            <Field label={t("licenses.form.discountNote")}>
              <input
                value={form.discountNote ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, discountNote: e.target.value || null }))}
                placeholder={t("licenses.form.discountPlaceholder")}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-4">
              <label className="font-mono text-[10px] text-txt-3 flex items-center gap-2">
                <input type="checkbox" checked={!!form.isTrial} onChange={(e) => setForm((f) => ({ ...f, isTrial: e.target.checked, trialDays: e.target.checked ? 7 : f.trialDays }))} />
                {t("licenses.form.isTrial")}
              </label>
              <label className="font-mono text-[10px] text-txt-3 flex items-center gap-2">
                <input type="checkbox" checked={!!form.sendEmail} onChange={(e) => setForm((f) => ({ ...f, sendEmail: e.target.checked }))} />
                {t("licenses.form.sendEmail")}
              </label>
            </div>
            <Button variant="primary" icon={<LicenseIcon size={14} />} onClick={issue} loading={licenses.issue.isPending} className="w-full sm:w-auto">
              {t("licenses.actions.issue")}
            </Button>
          </div>
        </section>

        <section>
          <SectionHeader num="01" title={t("licenses.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-[380px]">
            <AdminSearchInput
              value={search}
              onChange={setSearch}
              placeholder={t("licenses.searchPlaceholder")}
              width={380}
            />
          </div>
          <div className="max-w-full overflow-x-auto border border-border bg-ink-200">
          <table className="min-w-[760px] w-full text-left border-collapse">
            <thead className="bg-ink-300 border-b border-border">
              <tr>{[
                t("licenses.columns.key"),
                t("licenses.columns.plan"),
                t("licenses.columns.status"),
                t("licenses.columns.recipient"),
                t("licenses.columns.binding"),
                t("licenses.columns.expires"),
                t("licenses.columns.actions"),
              ].map((h) => <th key={h} className="px-3 py-2 font-mono text-[10px] uppercase tracking-[.14em] text-txt-4">{h}</th>)}</tr>
            </thead>
            <tbody>
              {licenses.isLoading ? <tr><td colSpan={7} className="px-3 py-8 text-center font-mono text-xs text-txt-4">{tc("common.loading")}</td></tr> : rows.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-b-0">
                  <td className="px-3 py-3 font-mono text-xs text-txt-1">{l.key}</td>
                  <td className="px-3 py-3 font-mono text-xs uppercase text-txt-2">{t(`shared.plans.${l.plan}`)}{l.isTrial ? ` · ${t("licenses.labels.trial")}` : ""}</td>
                  <td className="px-3 py-3"><StatusBadge status={l.status} /></td>
                  <td className="px-3 py-3 font-mono text-xs text-txt-3">{l.issuedToEmail ?? "—"}</td>
                  <td className="px-3 py-3 font-mono text-xs text-txt-3">{l.boundType ? `${t(`licenses.binding.${l.boundType}`)} #${l.boundId}` : "—"}</td>
                  <td className="px-3 py-3 font-mono text-xs text-txt-3">{formatDate(l.expiresAt)}</td>
                  <td className="px-3 py-3">
                    <ActionMenu
                      label={t("licenses.columns.actions")}
                      icon={<Gear size={12} />}
                      buttonVariant="secondary"
                      buttonSize="sm"
                      buttonClassName="h-8 px-3 text-xs"
                      menuStyle={{ minWidth: "12rem" }}
                      items={[
                        {
                          key: "copy",
                          label: t("licenses.actions.copy"),
                          icon: <Copy size={14} />,
                          onSelect: () => navigator.clipboard?.writeText(l.key),
                        },
                        {
                          key: "send",
                          label: t("licenses.actions.send"),
                          icon: <Mail size={14} />,
                          onSelect: () => licenses.send.mutate({ id: l.id }),
                        },
                        ...(l.status === "active" ? [{
                          key: "deactivate",
                          label: t("licenses.actions.deactivate"),
                          icon: <Ban size={14} />,
                          danger: true,
                          onSelect: () => licenses.deactivate.mutate(l.id),
                        }] : []),
                        ...(l.status === "deactivated" ? [{
                          key: "reactivate",
                          label: t("licenses.actions.reactivate"),
                          icon: <CheckCircle size={14} />,
                          onSelect: () => licenses.reactivate.mutate(l.id),
                        }] : []),
                        ...(l.status !== "revoked" ? [{
                          key: "revoke",
                          label: t("licenses.actions.revoke"),
                          icon: <Ban size={14} />,
                          danger: true,
                          onSelect: () => licenses.revoke.mutate({ id: l.id, reason: "manual" }),
                        }] : []),
                        {
                          key: "extend30",
                          label: t("licenses.actions.extend30"),
                          icon: <CalendarMonth size={14} />,
                          onSelect: () => licenses.extend.mutate({ id: l.id, addDays: 30 }),
                        },
                        {
                          key: "upgrade",
                          label: t("licenses.actions.upgrade"),
                          icon: <ArrowRight size={14} />,
                          onSelect: () => licenses.upgrade.mutate({ id: l.id, payload: { plan: "institution", durationDays: 365, issuedToEmail: l.issuedToEmail, discountNote: "upgrade", sendEmail: false } }),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
              {!licenses.isLoading && rows.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center font-mono text-xs text-txt-4">{t("licenses.empty")}</td></tr>}
            </tbody>
          </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}
