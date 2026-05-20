import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Grid, Plus, Ban, RefreshCw } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { InfoBanner } from "../../features/admin/components/shared";
import { NameForm } from "../../features/admin/components/departments/NameForm";
import { DepartmentCard, type Department } from "../../features/admin/components/departments/DepartmentCard";
import { ChairCard, type Chair } from "../../features/admin/components/departments/ChairCard";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

type ArchiveTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;
type EditTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;

export default function AdminDepartmentsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [selectedFacId, setSelectedFacId] = useState<number | null>(null);
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);

  const [showDeptForm, setShowDeptForm] = useState(false);
  const [showChairForm, setShowChairForm] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: "", shortName: "" });
  const [chairForm, setChairForm] = useState({ name: "", shortName: "" });

  const [editTarget, setEditTarget] = useState<EditTarget>(null);
  const [editForm, setEditForm] = useState({ name: "", shortName: "" });
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget>(null);

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [], isLoading: loadingFac } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", selectedUnivId],
    queryFn: () => adminService.getFaculties(selectedUnivId!).then((r) => r.data),
    enabled: selectedUnivId != null,
  });

  const { data: departments = [], isLoading: loadingDept } = useQuery<Department[]>({
    queryKey: ["admin", "departments", selectedFacId],
    queryFn: () => adminService.getDepartmentsByFaculty(selectedFacId!).then((r) => r.data),
    enabled: selectedFacId != null,
  });

  const { data: chairs = [], isLoading: loadingChairs } = useQuery<Chair[]>({
    queryKey: ["admin", "chairs", selectedDeptId],
    queryFn: () => adminService.getChairsByDepartment(selectedDeptId!).then((r) => r.data),
    enabled: selectedDeptId != null,
  });

  const createDeptMutation = useMutation({
    mutationFn: () => adminService.createDepartment({ facultyId: selectedFacId!, name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setShowDeptForm(false); setDeptForm({ name: "", shortName: "" }); },
  });

  const updateDeptMutation = useMutation({
    mutationFn: (id: number) => adminService.updateDepartment(id, { name: editForm.name, shortName: editForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setEditTarget(null); },
  });

  const archiveDeptMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveDepartment(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setArchiveTarget(null); },
  });

  const createChairMutation = useMutation({
    mutationFn: () => adminService.createChair({ departmentId: selectedDeptId!, name: chairForm.name, shortName: chairForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); setShowChairForm(false); setChairForm({ name: "", shortName: "" }); },
  });

  const updateChairMutation = useMutation({
    mutationFn: (id: number) => adminService.updateChair(id, { name: editForm.name, shortName: editForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); setEditTarget(null); },
  });

  const archiveChairMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveChair(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); setArchiveTarget(null); },
  });

  const openEditDept = (d: Department) => { setEditForm({ name: d.name, shortName: d.shortName ?? "" }); setEditTarget({ kind: "dept", item: d }); };
  const openEditChair = (ch: Chair) => { setEditForm({ name: ch.name, shortName: ch.shortName ?? "" }); setEditTarget({ kind: "chair", item: ch }); };

  const archiveLabel = archiveTarget?.item.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate");
  const archiveDesc = archiveTarget?.item.isActive
    ? t("shared.errors.deleteDataLost")
    : t("shared.errors.deleteDataLost");

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Grid size={18} />}
          title={t("departments.title")}
          subtitle={t("departments.subtitle")}
        />

        <InfoBanner text="Upravljanje departmanima i katedrama. Brisanje nije moguće — koristite arhiviranje kako bi se sačuvala konzistentnost podataka." />

        <section>
          <SectionHeader num="00" title={t("departments.sectionContext")} />
          <div className="border border-border bg-ink-200 px-4 py-3 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">{t("departments.universityLabel")}</label>
              <select
                className="px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
                style={{ minWidth: 220 }}
                value={selectedUnivId ?? ""}
                onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setSelectedFacId(null); setSelectedDeptId(null); setShowDeptForm(false); setShowChairForm(false); setEditTarget(null); }}
              >
                <option value="">— Odaberi —</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
              </select>
            </div>
            {selectedUnivId && (
              <div className="flex items-center gap-3">
                <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">{t("departments.facultyLabel")}</label>
                {loadingFac ? (
                  <Skeleton className="h-9 w-48" />
                ) : (
                  <select
                    className="px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
                    style={{ minWidth: 220 }}
                    value={selectedFacId ?? ""}
                    onChange={(e) => { setSelectedFacId(e.target.value ? Number(e.target.value) : null); setSelectedDeptId(null); setShowDeptForm(false); setShowChairForm(false); setEditTarget(null); }}
                  >
                    <option value="">— Odaberi —</option>
                    {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                  </select>
                )}
              </div>
            )}
          </div>
        </section>

        {selectedFacId && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionHeader num="01" title={t("departments.sectionDepts")} />
                {!showDeptForm && !editTarget && (
                  <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => setShowDeptForm(true)}>{t("departments.newDept")}</Button>
                )}
              </div>

              {showDeptForm && (
                <NameForm
                  title={t("departments.formNewDept")}
                  form={deptForm} onChange={setDeptForm}
                  onSave={() => createDeptMutation.mutate()}
                  onCancel={() => setShowDeptForm(false)}
                  isPending={createDeptMutation.isPending}
                />
              )}

              {editTarget?.kind === "dept" && (
                <NameForm
                  title={t("departments.formEditDept", { name: editTarget.item.name })}
                  form={editForm} onChange={setEditForm}
                  onSave={() => updateDeptMutation.mutate(editTarget.item.id)}
                  onCancel={() => setEditTarget(null)}
                  isPending={updateDeptMutation.isPending}
                  borderColor="border-signal-400/40"
                />
              )}

              {loadingDept ? (
                <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
              ) : departments.length === 0 ? (
                <div className="border border-border px-4 py-8 text-center text-txt-4 text-sm font-mono bg-ink-200">{t("departments.emptyDepts")}</div>
              ) : (
                <div className="space-y-2">
                  {departments.map((d) => (
                    <DepartmentCard
                      key={d.id} d={d}
                      isSelected={selectedDeptId === d.id}
                      onSelect={() => setSelectedDeptId(d.id === selectedDeptId ? null : d.id)}
                      onEdit={openEditDept}
                      onArchive={(item) => setArchiveTarget({ kind: "dept", item })}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionHeader num="02" title={selectedDeptId ? t("departments.sectionChairs") : t("departments.sectionSelectDept")} />
                {selectedDeptId && !showChairForm && !editTarget && (
                  <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => setShowChairForm(true)}>{t("departments.newChair")}</Button>
                )}
              </div>

              {selectedDeptId && showChairForm && (
                <NameForm
                  title={t("departments.formNewChair")}
                  form={chairForm} onChange={setChairForm}
                  onSave={() => createChairMutation.mutate()}
                  onCancel={() => setShowChairForm(false)}
                  isPending={createChairMutation.isPending}
                  borderColor="border-signal-400/40"
                />
              )}

              {editTarget?.kind === "chair" && (
                <NameForm
                  title={t("departments.formEditChair", { name: editTarget.item.name })}
                  form={editForm} onChange={setEditForm}
                  onSave={() => updateChairMutation.mutate(editTarget.item.id)}
                  onCancel={() => setEditTarget(null)}
                  isPending={updateChairMutation.isPending}
                />
              )}

              {!selectedDeptId ? (
                <div className="border border-border bg-ink-200 px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("departments.emptyChairs")}</div>
              ) : loadingChairs ? (
                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
              ) : chairs.length === 0 ? (
                <div className="border border-border bg-ink-200 px-4 py-8 text-center text-txt-4 text-sm font-mono">{t("departments.emptyChairsNone")}</div>
              ) : (
                <div className="space-y-2">
                  {chairs.map((ch) => (
                    <ChairCard
                      key={ch.id} ch={ch}
                      onEdit={openEditChair}
                      onArchive={(item) => setArchiveTarget({ kind: "chair", item })}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {archiveTarget && (
        <ConfirmDialog
          title={archiveTarget.item.isActive ? t("departments.confirm.archiveTitle", { name: archiveTarget.item.name }) : t("departments.confirm.restoreTitle", { name: archiveTarget.item.name })}
          description={archiveDesc}
          confirmLabel={archiveLabel}
          danger={archiveTarget.item.isActive}
          icon={archiveTarget.item.isActive ? <Ban size={16} /> : <RefreshCw size={16} />}
          loading={archiveDeptMutation.isPending || archiveChairMutation.isPending}
          onConfirm={() => {
            const newActive = !archiveTarget.item.isActive;
            if (archiveTarget.kind === "dept") {
              archiveDeptMutation.mutate({ id: archiveTarget.item.id, isActive: newActive });
            } else {
              archiveChairMutation.mutate({ id: archiveTarget.item.id, isActive: newActive });
            }
          }}
          onCancel={() => setArchiveTarget(null)}
        />
      )}
    </Layout>
  );
}
