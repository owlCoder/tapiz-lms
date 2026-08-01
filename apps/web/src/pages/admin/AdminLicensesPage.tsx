import { PageLoadingState } from "@/shared/components/ui/skeleton/PageLoadingState";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionMenu, Ban, Button, CalendarMonth, CheckCircle, ConfirmDialog, Copy, Eye, Gear, Mail, Plus, Select, SidePanel, Trash, X } from "@tapizlabs/ui";
import type { LicenseDto } from "../../features/license";
import { AdminSearchInput, Field, InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useLicenses, type IssueLicensePayload } from "../../features/license";
import type { PlanType } from "../../features/plan";
import { LicenseIcon } from "../../features/license/components/LicenseIcon";
import { AdminLicenseStatusBadge } from "./AdminLicenseStatusBadge";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";

function formatDate(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

const BYTES_PER_MB = 1024 * 1024;

function formatStorageBytes(bytes: number | null | undefined, unlimitedLabel: string): string {
  if (bytes == null) return unlimitedLabel;
  if (bytes >= 1024 * BYTES_PER_MB) return `${(bytes / (1024 * BYTES_PER_MB)).toFixed(1).replace(/\.0$/, "")} GB`;
  return `${Math.round(bytes / BYTES_PER_MB)} MB`;
}


export default function AdminLicensesPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const licenses = useLicenses();
  const [search, setSearch] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [details, setDetails] = useState<LicenseDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LicenseDto | null>(null);
  const [form, setForm] = useState<IssueLicensePayload>({ plan: "pro", durationDays: 365, isTrial: false, sendEmail: false });
  const [maxSubjectsInput, setMaxSubjectsInput] = useState("");
  const [maxStorageMbInput, setMaxStorageMbInput] = useState("");
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return licenses.data ?? [];
    return (licenses.data ?? []).filter((l) => [l.key, l.issuedToEmail, l.plan, l.status, l.discountNote].some((v) => String(v ?? "").toLowerCase().includes(q)));
  }, [licenses.data, search]);

  const openIssue = () => {
    setForm({ plan: "pro", durationDays: 365, isTrial: false, sendEmail: false });
    setMaxSubjectsInput("");
    setMaxStorageMbInput("");
    setPanelOpen(true);
  };
  const issue = () => {
    const storageMb = maxStorageMbInput.trim() === "" ? null : parseInt(maxStorageMbInput, 10) || null;
    const payload: IssueLicensePayload = {
      ...form,
      maxSubjects: maxSubjectsInput.trim() === "" ? null : parseInt(maxSubjectsInput, 10) || null,
      maxStorageBytes: storageMb != null ? storageMb * BYTES_PER_MB : null,
    };
    licenses.issue.mutate(payload, { onSuccess: () => setPanelOpen(false) });
  };
  const setPlan = (plan: PlanType) => setForm((f) => ({ ...f, plan }));

  return (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<LicenseIcon size={18} />}
          title={t("licenses.title")}
          subtitle={t("licenses.subtitle", { count: licenses.data?.length ?? 0 })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openIssue}>
              {t("licenses.actions.issue")}
            </Button>
          }
          aside={<InfoBanner text={t("licenses.info")} />}
        />

        <section>
          <SectionHeader title={t("licenses.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-95">
            <AdminSearchInput
              value={search}
              onChange={setSearch}
              placeholder={t("licenses.searchPlaceholder")}
              width={380}
            />
          </div>
          <div className="rounded-lg max-w-full overflow-hidden border border-border bg-ink-200">
          <div className="overflow-x-auto">
          <table className="min-w-190 w-full text-left border-collapse">
            <thead className="bg-ink-300 border-b border-border">
              <tr>{[
                t("licenses.columns.key"),
                t("licenses.columns.plan"),
                t("licenses.columns.status"),
                t("licenses.columns.recipient"),
                t("licenses.columns.binding"),
                t("licenses.columns.expires"),
                t("licenses.columns.actions"),
              ].map((h) => <th key={h} className="px-3 py-2 text-2xs font-semibold text-txt-4">{h}</th>)}</tr>
            </thead>
            <tbody>
              {licenses.isLoading ? <tr><td colSpan={7}><PageLoadingState size="compact" /></td></tr> : rows.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-b-0">
                  <td className="px-3 py-3 text-xs text-txt-1">{l.key}</td>
                  <td className="font-semibold px-3 py-3 text-xs text-txt-2">{t(`shared.plans.${l.plan}`)}{l.isTrial ? ` · ${t("licenses.labels.trial")}` : ""}</td>
                  <td className="px-3 py-3"><AdminLicenseStatusBadge status={l.status} /></td>
                  <td className="px-3 py-3 text-xs text-txt-3">{l.issuedToEmail ?? "-"}</td>
                  <td className="px-3 py-3 text-xs text-txt-3">{l.boundType ? (l.boundName ?? `${t(`licenses.binding.${l.boundType}`)} #${l.boundId}`) : "-"}</td>
                  <td className="px-3 py-3 text-xs text-txt-3">{formatDate(l.expiresAt)}</td>
                  <td className="px-3 py-3">
                    <ActionMenu
                      label={t("licenses.columns.actions")}
                      icon={<Gear size={12} />}
                      buttonVariant="secondary"
                      buttonSize="xs"
                      menuStyle={{ minWidth: "12rem" }}
                      items={[
                        {
                          key: "details",
                          label: t("licenses.actions.details"),
                          icon: <Eye size={14} />,
                          onSelect: () => setDetails(l),
                        },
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
                        // Ručna promena plana je uklonjena: plan je posledica naplate.
                        // Drugi plan → nova faktura sa tim planom → uplata aktivira.
                        ...(l.status === "revoked" || l.status === "expired" ? [{
                          key: "delete",
                          label: t("licenses.actions.delete"),
                          icon: <Trash size={14} />,
                          danger: true,
                          onSelect: () => setDeleteTarget(l),
                        }] : []),
                      ]}
                    />
                  </td>
                </tr>
              ))}
              {!licenses.isLoading && rows.length === 0 && <tr><td colSpan={7} className="px-3 py-6">
                    <TableEmptyState size="compact" glyph="billing" message={t("licenses.empty")} />
                  </td></tr>}
            </tbody>
          </table>
          </div>
          </div>
        </section>
      </div>

      {/* Izdavanje licence - SidePanel forma */}
      <SidePanel
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        title={t("licenses.issueSection")}
        subtitle={t("licenses.subtitle", { count: licenses.data?.length ?? 0 })}
        icon={<LicenseIcon size={18} />}
        closeLabel={tc("common.cancel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button fullWidth icon={<LicenseIcon size={14} />} onClick={issue} loading={licenses.issue.isPending}>
              {t("licenses.actions.issue")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setPanelOpen(false)}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label={t("licenses.form.plan")}>
            <Select value={form.plan} onChange={(e) => setPlan(e.target.value as PlanType)} className={inputClass}>
              <option value="starter">{t("shared.plans.starter")}</option>
              <option value="pro">{t("shared.plans.pro")}</option>
              <option value="institution">{t("shared.plans.institution")}</option>
            </Select>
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
          <Field label={t("licenses.form.maxSubjects")}>
            <input
              type="number"
              min={1}
              value={maxSubjectsInput}
              onChange={(e) => setMaxSubjectsInput(e.target.value)}
              placeholder={t("licenses.form.unlimited")}
              className={inputClass}
            />
          </Field>
          <Field label={t("licenses.form.maxStorage")}>
            <input
              type="number"
              min={1}
              value={maxStorageMbInput}
              onChange={(e) => setMaxStorageMbInput(e.target.value)}
              placeholder={t("licenses.form.unlimited")}
              className={inputClass}
            />
          </Field>
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="text-2xs text-txt-3 flex items-center gap-2">
              <input type="checkbox" checked={!!form.isTrial} onChange={(e) => setForm((f) => ({ ...f, isTrial: e.target.checked, trialDays: e.target.checked ? 7 : f.trialDays }))} />
              {t("licenses.form.isTrial")}
            </label>
            <label className="text-2xs text-txt-3 flex items-center gap-2">
              <input type="checkbox" checked={!!form.sendEmail} onChange={(e) => setForm((f) => ({ ...f, sendEmail: e.target.checked }))} />
              {t("licenses.form.sendEmail")}
            </label>
          </div>
        </div>
      </SidePanel>

      {/* Detalji licence - read-only pregled kome je izdata i za koju instituciju */}
      <SidePanel
        isOpen={!!details}
        onClose={() => setDetails(null)}
        title={t("licenses.detailsSection")}
        subtitle={details?.key}
        icon={<LicenseIcon size={18} />}
        closeLabel={tc("common.close")}
        footer={
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setDetails(null)}>
            {tc("common.close")}
          </Button>
        }
      >
        {details && (
          <dl className="space-y-3">
            {([
              [t("licenses.columns.key"), details.key],
              [t("licenses.columns.plan"), `${t(`shared.plans.${details.plan}`)}${details.isTrial ? ` · ${t("licenses.labels.trial")}` : ""}`],
              [t("licenses.columns.recipient"), details.issuedToEmail ?? "-"],
              [t("licenses.columns.binding"), details.boundType ? (details.boundName ?? `${t(`licenses.binding.${details.boundType}`)} #${details.boundId}`) : "-"],
              [t("licenses.detailLabels.issuedAt"), formatDate(details.issuedAt)],
              [t("licenses.detailLabels.activatedAt"), formatDate(details.activatedAt)],
              [t("licenses.columns.expires"), formatDate(details.expiresAt)],
              [t("licenses.detailLabels.discountNote"), details.discountNote ?? "-"],
              [t("licenses.form.maxSubjects"), details.maxSubjects != null ? String(details.maxSubjects) : t("licenses.form.unlimited")],
              [t("licenses.form.maxStorage"), formatStorageBytes(details.maxStorageBytes, t("licenses.form.unlimited"))],
            ] as const).map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 border-b border-border pb-2 last:border-b-0">
                <dt className="text-2xs font-semibold text-txt-4">{label}</dt>
                <dd className="text-xs text-txt-1 wrap-break-word">{value}</dd>
              </div>
            ))}
            <div className="flex flex-col gap-0.5">
              <dt className="text-2xs font-semibold text-txt-4">{t("licenses.columns.status")}</dt>
              <dd><AdminLicenseStatusBadge status={details.status} /></dd>
            </div>
          </dl>
        )}
      </SidePanel>

      {deleteTarget && (
        <ConfirmDialog
          title={t("licenses.deleteTitle")}
          description={t("licenses.deleteDesc", { key: deleteTarget.key })}
          confirmLabel={t("licenses.actions.delete")}
          loading={licenses.remove.isPending}
          onConfirm={() => licenses.remove.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) })}
          onCancel={() => setDeleteTarget(null)}
          icon={<Trash size={16} />}
          danger
        />
      )}
    </>
  );
}
