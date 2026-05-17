import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Table, Plus, X, Check, Edit, Ban, RefreshCw } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { Field, iS, InfoBanner } from "../../features/admin/components/shared";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface Department { id: number; name: string; shortName: string | null; isActive?: boolean; }
interface Chair { id: number; name: string; shortName: string | null; isActive?: boolean; }

// ── Sub-components ───────────────────────────────────────────────────────────

interface NameFormProps {
  title: string;
  form: { name: string; shortName: string };
  onChange: (f: { name: string; shortName: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  borderColor?: string;
}
function NameForm({ title, form, onChange, onSave, onCancel, isPending, borderColor = "border-primary-300/40" }: NameFormProps) {
  return (
    <div className={`border-2 ${borderColor} bg-ink-200 p-4 space-y-3 animate-fade-in-up`}>
      <p className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4">{title}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} placeholder="Naziv" />
        </Field>
        <Field label="Kratko ime (opciono)">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} placeholder="Kratko" />
        </Field>
      </div>
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" size="xs" icon={<Check size={12} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </div>
  );
}

interface DeptCardProps {
  d: Department;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: (d: Department) => void;
  onArchive: (d: Department) => void;
}
function DepartmentCard({ d, isSelected, onSelect, onEdit, onArchive }: DeptCardProps) {
  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer border border-border bg-ink-200 p-3 transition-colors ${
        isSelected ? "border-primary-300 bg-primary-300/5" : "hover:border-border-hi hover:bg-ink-300/30"
      } ${!d.isActive ? "opacity-50" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-txt-1 truncate">{d.name}</div>
          {d.shortName && <div className="font-mono text-[10px] text-txt-4 mt-0.5">{d.shortName}</div>}
          {!d.isActive && (
            <span className="inline-block mt-1 font-mono text-[9px] tracking-widest uppercase text-warn">Arhivirano</span>
          )}
        </div>
        <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => onEdit(d)} />
          <Button
            variant={d.isActive ? "outline-danger" : "outline-success"} size="xs"
            icon={d.isActive ? <Ban size={11} /> : <RefreshCw size={11} />}
            onClick={() => onArchive(d)}
          />
        </div>
      </div>
    </div>
  );
}

interface ChairCardProps {
  ch: Chair;
  onEdit: (ch: Chair) => void;
  onArchive: (ch: Chair) => void;
}
function ChairCard({ ch, onEdit, onArchive }: ChairCardProps) {
  return (
    <div className={`border border-border bg-ink-200 p-3 transition-colors hover:border-border-hi ${!ch.isActive ? "opacity-50" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-txt-1 truncate">{ch.name}</div>
          {ch.shortName && <div className="font-mono text-[10px] text-txt-4 mt-0.5">{ch.shortName}</div>}
          {!ch.isActive && (
            <span className="inline-block mt-1 font-mono text-[9px] tracking-widest uppercase text-warn">Arhivirano</span>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => onEdit(ch)} />
          <Button
            variant={ch.isActive ? "outline-danger" : "outline-success"} size="xs"
            icon={ch.isActive ? <Ban size={11} /> : <RefreshCw size={11} />}
            onClick={() => onArchive(ch)}
          />
        </div>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

type ArchiveTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;
type EditTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;

export default function AdminDepartmentsPage() {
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

  const archiveLabel = archiveTarget?.item.isActive ? "Arhivirati" : "Aktivirati";
  const archiveDesc = archiveTarget?.item.isActive
    ? "Arhiviranje onemogućava korišćenje ove jedinice, ali čuva sve veze podataka."
    : "Aktivacija ponovo omogućava korišćenje ove organizacione jedinice.";

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Table size={18} />}
          title="Departmani i katedre"
          subtitle="Hijerarhija organizacionih jedinica"
        />

        <InfoBanner text="Upravljanje departmanima i katedrama. Brisanje nije moguće — koristite arhiviranje kako bi se sačuvala konzistentnost podataka." />

        {/* Selectors */}
        <section>
          <SectionHeader num="00" title="ODABIR KONTEKSTA" />
          <div className="border border-border bg-ink-200 px-4 py-3 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">Univerzitet</label>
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
                <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">Fakultet</label>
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
            {/* Departments column */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionHeader num="01" title="DEPARTMANI" />
                {!showDeptForm && !editTarget && (
                  <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => setShowDeptForm(true)}>Novi departman</Button>
                )}
              </div>

              {showDeptForm && (
                <NameForm
                  title="NOVI DEPARTMAN"
                  form={deptForm} onChange={setDeptForm}
                  onSave={() => createDeptMutation.mutate()}
                  onCancel={() => setShowDeptForm(false)}
                  isPending={createDeptMutation.isPending}
                />
              )}

              {editTarget?.kind === "dept" && (
                <NameForm
                  title={`IZMENA — ${editTarget.item.name}`}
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
                <div className="border border-border px-4 py-8 text-center text-txt-4 text-sm font-mono bg-ink-200">Nema departmana</div>
              ) : (
                <div className="space-y-2">
                  {departments.map((d) => (
                    <DepartmentCard
                      key={d.id}
                      d={d}
                      isSelected={selectedDeptId === d.id}
                      onSelect={() => setSelectedDeptId(d.id === selectedDeptId ? null : d.id)}
                      onEdit={openEditDept}
                      onArchive={(item) => setArchiveTarget({ kind: "dept", item })}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Chairs column */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <SectionHeader num="02" title={selectedDeptId ? "KATEDRE" : "ODABERITE DEPARTMAN"} />
                {selectedDeptId && !showChairForm && !editTarget && (
                  <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => setShowChairForm(true)}>Nova katedra</Button>
                )}
              </div>

              {selectedDeptId && showChairForm && (
                <NameForm
                  title="NOVA KATEDRA"
                  form={chairForm} onChange={setChairForm}
                  onSave={() => createChairMutation.mutate()}
                  onCancel={() => setShowChairForm(false)}
                  isPending={createChairMutation.isPending}
                  borderColor="border-signal-400/40"
                />
              )}

              {editTarget?.kind === "chair" && (
                <NameForm
                  title={`IZMENA — ${editTarget.item.name}`}
                  form={editForm} onChange={setEditForm}
                  onSave={() => updateChairMutation.mutate(editTarget.item.id)}
                  onCancel={() => setEditTarget(null)}
                  isPending={updateChairMutation.isPending}
                />
              )}

              {!selectedDeptId ? (
                <div className="border border-border bg-ink-200 px-4 py-10 text-center text-txt-4 text-sm font-mono">Kliknite na departman za prikaz katedri</div>
              ) : loadingChairs ? (
                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
              ) : chairs.length === 0 ? (
                <div className="border border-border bg-ink-200 px-4 py-8 text-center text-txt-4 text-sm font-mono">Nema katedri</div>
              ) : (
                <div className="space-y-2">
                  {chairs.map((ch) => (
                    <ChairCard
                      key={ch.id}
                      ch={ch}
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
          title={`${archiveLabel} "${archiveTarget.item.name}"?`}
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
