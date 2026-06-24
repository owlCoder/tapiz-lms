import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader, SidePanel, FormError, Button, ConfirmDialog, Layers, Plus, Trash, Check, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { adminService, InfoBanner, Field, adminInputClass as iS } from "../../features/admin";
import { UniversityRow, type University } from "../../features/admin";
import { UniversitySkeletonRows } from "../../features/admin";
import { PLAN_TYPES } from "../../features/plan/planConfig";

type PanelMode = { type: "create" } | { type: "edit"; u: University } | { type: "license"; u: University } | null;

export default function AdminUniversitiesPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [panel, setPanel] = useState<PanelMode>(null);
  const [form, setForm] = useState({ name: "", shortName: "", city: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });
  const [deleteTarget, setDeleteTarget] = useState<University | null>(null);

  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "universities"] });
  const closePanel = () => setPanel(null);

  const createMutation = useMutation({
    mutationFn: () => adminService.createUniversity({ name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { invalidate(); closePanel(); },
  });

  const updateMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { invalidate(); closePanel(); },
  });

  const licenseMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, {
      plan: licForm.plan,
      licenseActive: licForm.licenseActive,
      licenseExpiresAt: licForm.licenseExpiresAt || null,
    }),
    onSuccess: () => { invalidate(); closePanel(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUniversity(id),
    onSuccess: () => { invalidate(); setDeleteTarget(null); },
  });

  const openCreate = () => {
    setForm({ name: "", shortName: "", city: "" });
    setPanel({ type: "create" });
  };
  const openEdit = (u: University) => {
    setForm({ name: u.name, shortName: u.shortName, city: u.city ?? "" });
    setPanel({ type: "edit", u });
  };
  const openLicense = (u: University) => {
    setLicForm({ plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" });
    setPanel({ type: "license", u });
  };

  const isLicense = panel?.type === "license";
  const isEditOrCreate = panel?.type === "create" || panel?.type === "edit";
  const panelTitle = panel?.type === "create"
    ? t("shared.forms.newUniversity")
    : panel?.type === "edit"
      ? t("shared.forms.editUniversity", { defaultValue: panel.u.name })
      : isLicense
        ? t("shared.actions.license")
        : "";

  const savePanel = () => {
    if (panel?.type === "create") createMutation.mutate();
    else if (panel?.type === "edit") updateMutation.mutate(panel.u.id);
    else if (panel?.type === "license") licenseMutation.mutate(panel.u.id);
  };
  const savePending = createMutation.isPending || updateMutation.isPending || licenseMutation.isPending;
  const saveError = createMutation.isError || updateMutation.isError || licenseMutation.isError;

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Layers size={18} />}
          title={t("universities.title")}
          subtitle={t("universities.subtitle", { count: universities.length, label: universities.length === 1 ? t("universities.toggleOpen").toLowerCase() : "univerziteta" })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
              {t("universities.toggleOpen")}
            </Button>
          }
        />

        <InfoBanner text={t("universities.info")} />

        <section>
          <SectionHeader num="01" title={t("universities.section")} />
          <div className="border border-border">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {[t("universities.columns.name"), t("universities.columns.short"), t("universities.columns.city"), t("universities.columns.plan"), t("universities.columns.license"), t("universities.columns.actions")].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <UniversitySkeletonRows /> : universities.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("universities.empty")}</td></tr>
                ) : universities.map((u) => (
                  <UniversityRow
                    key={u.id} u={u}
                    onEdit={openEdit} onLicense={openLicense} onDelete={setDeleteTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <SidePanel
        isOpen={panel !== null}
        onClose={closePanel}
        title={panelTitle}
        subtitle={t("universities.section")}
        icon={<Layers size={18} />}
        closeLabel={tc("common.cancel")}
        footer={
          <div className="flex gap-2">
            <Button fullWidth icon={<Check size={14} />} onClick={savePanel} loading={savePending}>
              {tc("common.save")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={closePanel}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        {isEditOrCreate && (
          <div className="space-y-4">
            <Field label={t("shared.fields.name")}>
              <input className={iS} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("shared.placeholders.university")} />
            </Field>
            <Field label={t("shared.fields.shortName")}>
              <input className={iS} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder={t("shared.placeholders.universityShort")} />
            </Field>
            <Field label={t("shared.fields.city")}>
              <input className={iS} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder={t("shared.placeholders.city")} />
            </Field>
            <FormError message={saveError ? t("shared.errors.createError") : null} />
          </div>
        )}
        {isLicense && (
          <div className="space-y-4">
            <Field label={t("shared.fields.plan")}>
              <select className={iS} value={licForm.plan} onChange={(e) => setLicForm({ ...licForm, plan: e.target.value })}>
                {PLAN_TYPES.map((p) => <option key={p} value={p}>{t(`shared.plans.${p}`)}</option>)}
              </select>
            </Field>
            <Field label={t("shared.fields.licenseExpires")}>
              <input type="date" className={iS} value={licForm.licenseExpiresAt} onChange={(e) => setLicForm({ ...licForm, licenseExpiresAt: e.target.value })} />
            </Field>
            <label className="flex items-center gap-3 text-sm text-txt-2">
              <input type="checkbox" checked={licForm.licenseActive}
                onChange={(e) => setLicForm({ ...licForm, licenseActive: e.target.checked })} className="accent-primary-300 w-4 h-4" />
              {t("shared.fields.licenseActive")}
            </label>
            <FormError message={saveError ? t("shared.errors.createError") : null} />
          </div>
        )}
      </SidePanel>

      {deleteTarget && (
        <ConfirmDialog
          title={t("universities.confirm.deleteTitle", { name: deleteTarget.name })}
          description={t("universities.confirm.deleteDesc")}
          confirmLabel={t("universities.confirm.delete")} danger
          icon={<Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </Layout>
  );
}
