import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader, SidePanel, Button, Skeleton, ConfirmDialog, Grid, Plus, Ban, RefreshCw, Check, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { adminService, InfoBanner, Field, adminInputClass as iS, DepartmentCard, ChairCard, type Department, type Chair } from "../../features/admin";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

type ArchiveTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;
type PanelMode =
  | { type: "newDept" }
  | { type: "editDept"; item: Department }
  | { type: "newChair" }
  | { type: "editChair"; item: Chair }
  | null;

export default function AdminDepartmentsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [selectedFacId, setSelectedFacId] = useState<number | null>(null);
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);

  const [panel, setPanel] = useState<PanelMode>(null);
  const [form, setForm] = useState({ name: "", shortName: "" });
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget>(null);

  const closePanel = () => setPanel(null);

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
    mutationFn: () => adminService.createDepartment({ facultyId: selectedFacId!, name: form.name, shortName: form.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); closePanel(); },
  });

  const updateDeptMutation = useMutation({
    mutationFn: (id: number) => adminService.updateDepartment(id, { name: form.name, shortName: form.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); closePanel(); },
  });

  const archiveDeptMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveDepartment(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments", selectedFacId] }); setArchiveTarget(null); },
  });

  const createChairMutation = useMutation({
    mutationFn: () => adminService.createChair({ departmentId: selectedDeptId!, name: form.name, shortName: form.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); closePanel(); },
  });

  const updateChairMutation = useMutation({
    mutationFn: (id: number) => adminService.updateChair(id, { name: form.name, shortName: form.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); closePanel(); },
  });

  const archiveChairMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveChair(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs", selectedDeptId] }); setArchiveTarget(null); },
  });

  const openNewDept = () => { setForm({ name: "", shortName: "" }); setPanel({ type: "newDept" }); };
  const openEditDept = (d: Department) => { setForm({ name: d.name, shortName: d.shortName ?? "" }); setPanel({ type: "editDept", item: d }); };
  const openNewChair = () => { setForm({ name: "", shortName: "" }); setPanel({ type: "newChair" }); };
  const openEditChair = (ch: Chair) => { setForm({ name: ch.name, shortName: ch.shortName ?? "" }); setPanel({ type: "editChair", item: ch }); };

  const savePanel = () => {
    if (panel?.type === "newDept") createDeptMutation.mutate();
    else if (panel?.type === "editDept") updateDeptMutation.mutate(panel.item.id);
    else if (panel?.type === "newChair") createChairMutation.mutate();
    else if (panel?.type === "editChair") updateChairMutation.mutate(panel.item.id);
  };
  const savePending = createDeptMutation.isPending || updateDeptMutation.isPending || createChairMutation.isPending || updateChairMutation.isPending;
  const panelTitle = panel?.type === "newDept" ? t("departments.formNewDept")
    : panel?.type === "editDept" ? t("departments.formEditDept", { name: panel.item.name })
      : panel?.type === "newChair" ? t("departments.formNewChair")
        : panel?.type === "editChair" ? t("departments.formEditChair", { name: panel.item.name })
          : "";

  const archiveLabel = archiveTarget?.item.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate");
  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Grid size={18} />}
          title={t("departments.title")}
          subtitle={t("departments.subtitle")}
        />

        <InfoBanner text={t("departments.info")} />

        <section>
          <SectionHeader num="00" title={t("departments.sectionContext")} />
          <div className="border border-border bg-ink-200 px-4 py-3 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">{t("departments.universityLabel")}</label>
              <select
                className="min-w-55 border border-border bg-ink-300 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
                value={selectedUnivId ?? ""}
                onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setSelectedFacId(null); setSelectedDeptId(null); setPanel(null); }}
              >
                <option value="">{t("shared.options.selectUniversity")}</option>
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
                    className="min-w-55 border border-border bg-ink-300 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
                    value={selectedFacId ?? ""}
                    onChange={(e) => { setSelectedFacId(e.target.value ? Number(e.target.value) : null); setSelectedDeptId(null); setPanel(null); }}
                  >
                    <option value="">{t("shared.options.selectFaculty")}</option>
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
                <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={openNewDept}>{t("departments.newDept")}</Button>
              </div>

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
                {selectedDeptId && (
                  <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={openNewChair}>{t("departments.newChair")}</Button>
                )}
              </div>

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

      <SidePanel
        isOpen={panel !== null}
        onClose={closePanel}
        title={panelTitle}
        subtitle={t("departments.subtitle")}
        icon={<Grid size={18} />}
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
        <div className="space-y-4">
          <Field label={t("departments.nameLabel")}>
            <input className={iS} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("departments.nameLabel")} />
          </Field>
          <Field label={t("departments.shortNameLabel")}>
            <input className={iS} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
          </Field>
        </div>
      </SidePanel>

      {archiveTarget && (
        <ConfirmDialog
          title={archiveTarget.item.isActive ? t("departments.confirm.archiveTitle", { name: archiveTarget.item.name }) : t("departments.confirm.restoreTitle", { name: archiveTarget.item.name })}
          description={t("shared.errors.deleteDataLost")}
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
