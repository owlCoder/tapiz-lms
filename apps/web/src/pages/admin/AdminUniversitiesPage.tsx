import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Layers, Plus, Trash } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { UniversityCreateForm } from "../../features/admin/components/universities/UniversityCreateForm";
import { UniversityRow, type University, type ActiveRow } from "../../features/admin/components/universities/UniversityRow";
import { UniversitySkeletonRows } from "../../features/admin/components/universities/UniversitySkeletonRows";

export default function AdminUniversitiesPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [activeRow, setActiveRow] = useState<ActiveRow>(null);
  const [form, setForm] = useState({ name: "", shortName: "", city: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });
  const [deleteTarget, setDeleteTarget] = useState<University | null>(null);

  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createUniversity({ name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setShowCreate(false); },
  });

  const updateMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setActiveRow(null); },
  });

  const licenseMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, {
      plan: licForm.plan,
      licenseActive: licForm.licenseActive,
      licenseExpiresAt: licForm.licenseExpiresAt || null,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setActiveRow(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUniversity(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setDeleteTarget(null); },
  });

  const openEdit = (u: University) => {
    setForm({ name: u.name, shortName: u.shortName, city: u.city ?? "" });
    setActiveRow({ type: "edit", u });
  };
  const openLicense = (u: University) => {
    setLicForm({ plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" });
    setActiveRow({ type: "license", u });
  };

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Layers size={18} />}
          title={t("universities.title")}
          subtitle={t("universities.subtitle", { count: universities.length, label: universities.length === 1 ? t("universities.toggleOpen").toLowerCase() : "univerziteta" })}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setActiveRow(null); }}>
              {showCreate ? t("universities.toggleClose") : t("universities.toggleOpen")}
            </Button>
          }
        />

        <InfoBanner text={t("universities.info")} />

        {showCreate && (
          <UniversityCreateForm
            form={form} onChange={setForm}
            onSave={() => createMutation.mutate()}
            onCancel={() => setShowCreate(false)}
            isPending={createMutation.isPending}
            isError={createMutation.isError}
          />
        )}

        <section>
          <SectionHeader num="01" title={t("universities.section")} />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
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
                    key={u.id} u={u} activeRow={activeRow}
                    editForm={form} onEditFormChange={setForm}
                    licForm={licForm} onLicFormChange={setLicForm}
                    onEdit={openEdit} onLicense={openLicense} onDelete={setDeleteTarget}
                    onSaveEdit={() => updateMutation.mutate(u.id)}
                    onSaveLicense={() => licenseMutation.mutate(u.id)}
                    onCancel={() => setActiveRow(null)}
                    editPending={updateMutation.isPending}
                    licensePending={licenseMutation.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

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
