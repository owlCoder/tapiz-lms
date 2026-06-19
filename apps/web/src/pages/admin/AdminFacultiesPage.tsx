import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader, SidePanel, FormError, Button, ConfirmDialog, Faculty as FacultyIcon, Plus, Trash, Check, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { adminService, InfoBanner, Field, adminInputClass as iS } from "../../features/admin";
import { FacultyRow, type Faculty, FacultySkeletonRows, FacultyLogoFormCell } from "../../features/admin";
import { PLAN_TYPES } from "../../features/plan/planConfig";

interface University { id: number; name: string; shortName: string; }

type PanelMode =
  | { type: "create" }
  | { type: "edit"; f: Faculty }
  | { type: "license"; f: Faculty }
  | { type: "logo"; f: Faculty }
  | null;

export default function AdminFacultiesPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [panel, setPanel] = useState<PanelMode>(null);
  const [nameForm, setNameForm] = useState({ name: "", shortName: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });
  const [deleteTarget, setDeleteTarget] = useState<Faculty | null>(null);

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [], isLoading } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", selectedUnivId],
    queryFn: () => adminService.getFaculties(selectedUnivId!).then((r) => r.data),
    enabled: selectedUnivId != null,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin", "faculties"] });
  const closePanel = () => setPanel(null);

  const createMutation = useMutation({
    mutationFn: () => adminService.createFaculty({ universityId: selectedUnivId!, name: nameForm.name, shortName: nameForm.shortName }),
    onSuccess: () => { invalidate(); closePanel(); },
  });

  const editMutation = useMutation({
    mutationFn: (facId: number) => adminService.updateFaculty(facId, { name: nameForm.name, shortName: nameForm.shortName }),
    onSuccess: () => { invalidate(); closePanel(); },
  });

  const licenseMutation = useMutation({
    mutationFn: (facId: number) => adminService.setFacultyLicense(facId, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { invalidate(); closePanel(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => { invalidate(); setDeleteTarget(null); },
  });

  const openCreate = () => { setNameForm({ name: "", shortName: "" }); setPanel({ type: "create" }); };
  const openEdit = (f: Faculty) => { setNameForm({ name: f.name, shortName: f.shortName }); setPanel({ type: "edit", f }); };
  const openLicense = (f: Faculty) => {
    setLicForm({ plan: f.plan, licenseActive: f.licenseActive ?? false, licenseExpiresAt: f.licenseExpiresAt?.slice(0, 10) ?? "" });
    setPanel({ type: "license", f });
  };
  const openLogo = (f: Faculty) => setPanel({ type: "logo", f });

  const selectedUniv = universities.find((u) => u.id === selectedUnivId);

  const isNameForm = panel?.type === "create" || panel?.type === "edit";
  const isLicense = panel?.type === "license";
  const isLogo = panel?.type === "logo";
  const panelTitle = panel?.type === "create"
    ? t("faculties.toggleOpen")
    : panel?.type === "edit"
      ? panel.f.name
      : panel?.type === "license"
        ? t("shared.actions.license")
        : panel?.type === "logo"
          ? t("faculties.logo.section")
          : "";

  const savePanel = () => {
    if (panel?.type === "create") createMutation.mutate();
    else if (panel?.type === "edit") editMutation.mutate(panel.f.id);
    else if (panel?.type === "license") licenseMutation.mutate(panel.f.id);
  };
  const savePending = createMutation.isPending || editMutation.isPending || licenseMutation.isPending;
  const saveError = createMutation.isError || editMutation.isError || licenseMutation.isError;

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<FacultyIcon size={18} />}
          title={t("faculties.title")}
          subtitle={selectedUnivId ? t("faculties.subtitleSelected", { count: faculties.length, name: selectedUniv?.name ?? "" }) : t("faculties.subtitleEmpty")}
          actions={
            selectedUnivId ? (
              <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
                {t("faculties.toggleOpen")}
              </Button>
            ) : undefined
          }
        />

        <InfoBanner text={t("faculties.info")} />

        <section>
          <SectionHeader num="00" title={t("faculties.sectionUniversity")} />
          <div className="border border-border bg-ink-200 px-4 py-3 flex items-center gap-4">
            <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">{t("faculties.universityLabel")}</label>
            <select
              className="flex-1 max-w-xs px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
              value={selectedUnivId ?? ""}
              onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setPanel(null); }}
            >
              <option value="">{t("shared.options.selectUniversity")}</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </div>
        </section>

        {selectedUnivId && (
          <section>
            <SectionHeader num="01" title={t("faculties.section")} />
            <div className="border border-border">
              <table className="w-full text-sm table-collapse">
                <thead className="hidden md:table-header-group">
                  <tr className="border-b border-border bg-ink-300">
                    {[t("faculties.columns.name"), t("faculties.columns.short"), t("faculties.columns.plan"), t("faculties.columns.license"), t("faculties.columns.actions")].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? <FacultySkeletonRows cols={5} /> : faculties.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("faculties.empty")}</td></tr>
                  ) : faculties.map((f) => (
                    <FacultyRow
                      key={f.id} f={f}
                      onEdit={openEdit} onLicense={openLicense} onLogo={openLogo} onDelete={setDeleteTarget}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <SidePanel
        isOpen={panel !== null}
        onClose={closePanel}
        title={panelTitle}
        subtitle={t("faculties.section")}
        icon={<FacultyIcon size={18} />}
        closeLabel={tc("common.cancel")}
        footer={
          isLogo ? undefined : (
            <div className="flex gap-2">
              <Button fullWidth icon={<Check size={14} />} onClick={savePanel} loading={savePending}>
                {tc("common.save")}
              </Button>
              <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={closePanel}>
                {tc("common.cancel")}
              </Button>
            </div>
          )
        }
      >
        {isNameForm && (
          <div className="space-y-4">
            <Field label={t("shared.fields.name")}>
              <input className={iS} value={nameForm.name} onChange={(e) => setNameForm({ ...nameForm, name: e.target.value })} />
            </Field>
            <Field label={t("shared.fields.shortName")}>
              <input className={iS} value={nameForm.shortName} onChange={(e) => setNameForm({ ...nameForm, shortName: e.target.value })} />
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
        {isLogo && panel?.type === "logo" && (
          <FacultyLogoFormCell facultyId={panel.f.id} currentLogoUrl={panel.f.logoUrl ?? null} onClose={closePanel} />
        )}
      </SidePanel>

      {deleteTarget && (
        <ConfirmDialog
          title={t("faculties.confirm.deleteTitle", { name: deleteTarget.name })}
          description={t("faculties.confirm.deleteDesc")}
          confirmLabel={t("faculties.confirm.deleteLabel")} danger
          icon={<Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </Layout>
  );
}
