import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Clipboard, Plus, Trash } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { FacultyCreateForm } from "../../features/admin/components/faculties/FacultyCreateForm";
import { FacultyRow, type Faculty, type ActiveRow } from "../../features/admin/components/faculties/FacultyRow";
import { FacultySkeletonRows } from "../../features/admin/components/faculties/FacultySkeletonRows";

interface University { id: number; name: string; shortName: string; }

export default function AdminFacultiesPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [activeRow, setActiveRow] = useState<ActiveRow>(null);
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

  const createMutation = useMutation({
    mutationFn: () => adminService.createFaculty({ universityId: selectedUnivId!, name: nameForm.name, shortName: nameForm.shortName }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setShowCreate(false); },
  });

  const editMutation = useMutation({
    mutationFn: (facId: number) => adminService.updateFaculty(facId, { name: nameForm.name, shortName: nameForm.shortName }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setActiveRow(null); },
  });

  const licenseMutation = useMutation({
    mutationFn: (facId: number) => adminService.setFacultyLicense(facId, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setActiveRow(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setDeleteTarget(null); },
  });

  const openEdit = (f: Faculty) => { setNameForm({ name: f.name, shortName: f.shortName }); setActiveRow({ type: "edit", f }); };
  const openLicense = (f: Faculty) => {
    setLicForm({ plan: f.plan, licenseActive: f.licenseActive ?? false, licenseExpiresAt: f.licenseExpiresAt?.slice(0, 10) ?? "" });
    setActiveRow({ type: "license", f });
  };
  const openLogo = (f: Faculty) => setActiveRow({ type: "logo", f });

  const selectedUniv = universities.find((u) => u.id === selectedUnivId);

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Clipboard size={18} />}
          title={t("faculties.title")}
          subtitle={selectedUnivId ? t("faculties.subtitleSelected", { count: faculties.length, name: selectedUniv?.name ?? "" }) : t("faculties.subtitleEmpty")}
          action={
            selectedUnivId && (
              <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setActiveRow(null); }}>
                {showCreate ? t("faculties.toggleClose") : t("faculties.toggleOpen")}
              </Button>
            )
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
              onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setShowCreate(false); setActiveRow(null); }}
            >
              <option value="">{t("shared.options.selectUniversity")}</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </div>
        </section>

        {showCreate && (
          <FacultyCreateForm
            form={nameForm} onChange={setNameForm}
            onSave={() => createMutation.mutate()}
            onCancel={() => setShowCreate(false)}
            isPending={createMutation.isPending}
            isError={createMutation.isError}
          />
        )}

        {selectedUnivId && (
          <section>
            <SectionHeader num="01" title={t("faculties.section")} />
            <div className="border border-border">
              <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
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
                      key={f.id} f={f} activeRow={activeRow}
                      nameForm={nameForm} onNameFormChange={setNameForm}
                      licForm={licForm} onLicFormChange={setLicForm}
                      onEdit={openEdit} onLicense={openLicense} onLogo={openLogo} onDelete={setDeleteTarget}
                      onSaveEdit={() => editMutation.mutate(f.id)}
                      onSaveLicense={() => licenseMutation.mutate(f.id)}
                      onCancel={() => setActiveRow(null)}
                      editPending={editMutation.isPending}
                      licensePending={licenseMutation.isPending}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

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
