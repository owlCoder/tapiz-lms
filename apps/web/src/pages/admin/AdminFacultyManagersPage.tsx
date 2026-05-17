import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Clipboard, Plus, X, Check, Trash, UserCheck, UserMinus, Edit } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { StatusBadge, Field, iS, InfoBanner } from "../../features/admin/components/shared";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface FacultyManager {
  id: number; facultyId: number; email: string;
  firstName: string; lastName: string; isActive: boolean | null; createdAt: string | null;
}

const EMPTY_CREATE = { universityId: "" as number | "", facultyId: "" as number | "", email: "", firstName: "", lastName: "", password: "" };
const EMPTY_EDIT = { firstName: "", lastName: "", email: "" };

// ── Sub-components ───────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[40, 44, 24, 16, 28].map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 w-${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

interface CreateFormProps {
  form: typeof EMPTY_CREATE;
  onChange: (f: typeof EMPTY_CREATE) => void;
  universities: University[];
  faculties: Faculty[];
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}
function ManagerCreateForm({ form, onChange, universities, faculties, onSave, onCancel, isPending, isError }: CreateFormProps) {
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title="NOVI FACULTY MENADŽER" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Univerzitet">
          <select className={iS} value={form.universityId}
            onChange={(e) => onChange({ ...form, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
            <option value="">— Odaberi univerzitet —</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </Field>
        <Field label="Fakultet">
          <select className={iS} value={form.facultyId}
            onChange={(e) => onChange({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}
            disabled={!form.universityId}>
            <option value="">— Odaberi fakultet —</option>
            {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
          </select>
        </Field>
        <Field label="Email">
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </Field>
        <Field label="Ime">
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label="Prezime">
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label="Lozinka">
          <input type="password" className={iS} value={form.password} onChange={(e) => onChange({ ...form, password: e.target.value })} />
        </Field>
      </div>
      {isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju. Proverite podatke.</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Kreiraj</Button>
      </div>
    </div>
  );
}

interface EditFormCellProps {
  form: typeof EMPTY_EDIT;
  onChange: (f: typeof EMPTY_EDIT) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function ManagerEditFormCell({ form, onChange, onSave, onCancel, isPending }: EditFormCellProps) {
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Ime">
          <input className={iS} value={form.firstName} onChange={(e) => onChange({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label="Prezime">
          <input className={iS} value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label="Email">
          <input type="email" className={iS} value={form.email} onChange={(e) => onChange({ ...form, email: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}

interface ManagerRowProps {
  m: FacultyManager;
  isEditOpen: boolean;
  editForm: typeof EMPTY_EDIT;
  onEditFormChange: (f: typeof EMPTY_EDIT) => void;
  facultyLabel: (id: number) => string;
  onEdit: (m: FacultyManager) => void;
  onToggleActive: (m: FacultyManager) => void;
  onDelete: (m: FacultyManager) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  editPending: boolean;
}
function ManagerTableRow({ m, isEditOpen, editForm, onEditFormChange, facultyLabel, onEdit, onToggleActive, onDelete, onSaveEdit, onCancelEdit, editPending }: ManagerRowProps) {
  return (
    <>
      <tr className={`border-t border-border transition-colors ${isEditOpen ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{m.firstName} {m.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{m.email}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{facultyLabel(m.facultyId)}</td>
        <td className="px-4 py-3"><StatusBadge active={m.isActive ?? false} /></td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancelEdit() : onEdit(m)}>Izmeni</Button>
            <Button
              variant={m.isActive ? "outline-danger" : "outline-success"} size="xs"
              icon={m.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(m)}>
              {m.isActive ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
            <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(m)}>Obriši</Button>
          </div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="border-t border-primary-300/30">
          <ManagerEditFormCell
            form={editForm} onChange={onEditFormChange}
            onSave={onSaveEdit} onCancel={onCancelEdit}
            isPending={editPending}
          />
        </tr>
      )}
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminFacultyManagersPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<FacultyManager | null>(null);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [deleteTarget, setDeleteTarget] = useState<FacultyManager | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<FacultyManager | null>(null);

  const { data: managers = [], isLoading } = useQuery<FacultyManager[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", createForm.universityId],
    queryFn: () => adminService.getFaculties(createForm.universityId as number).then((r) => r.data),
    enabled: !!createForm.universityId,
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createFacultyManager({ facultyId: Number(createForm.facultyId), email: createForm.email, firstName: createForm.firstName, lastName: createForm.lastName, password: createForm.password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setShowCreate(false); setCreateForm(EMPTY_CREATE); },
  });

  const editMutation = useMutation({
    mutationFn: (id: number) => adminService.updateFacultyManager(id, { firstName: editForm.firstName, lastName: editForm.lastName, email: editForm.email }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setEditTarget(null); },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateFacultyManager(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setConfirmToggle(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFacultyManager(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setDeleteTarget(null); },
  });

  const openEdit = (m: FacultyManager) => {
    setEditForm({ firstName: m.firstName, lastName: m.lastName, email: m.email });
    setEditTarget(m);
  };
  const closeEdit = () => setEditTarget(null);

  const allFaculties = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties-all"],
    queryFn: async () => {
      const univsRes = await adminService.getUniversities();
      const univs: University[] = univsRes.data;
      const results = await Promise.all(univs.map((u) => adminService.getFaculties(u.id).then((r) => r.data as Faculty[])));
      return results.flat();
    },
  });

  const facultyLabel = (facId: number) => {
    const f = allFaculties.data?.find((x) => x.id === facId);
    return f ? f.shortName : `F${facId}`;
  };

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Clipboard size={18} />}
          title="Faculty Menadžeri"
          subtitle={`${managers.length} menadžera · Upravljanje pristupom po fakultetima`}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); closeEdit(); }}>
              {showCreate ? "Zatvori" : "Novi menadžer"}
            </Button>
          }
        />

        <InfoBanner text="Pregled i upravljanje faculty menadžerima — kreiranje naloga, izmena podataka i kontrola pristupa." />

        {showCreate && (
          <ManagerCreateForm
            form={createForm} onChange={setCreateForm}
            universities={universities} faculties={faculties}
            onSave={() => createMutation.mutate()}
            onCancel={() => { setShowCreate(false); setCreateForm(EMPTY_CREATE); }}
            isPending={createMutation.isPending}
            isError={createMutation.isError}
          />
        )}

        <section>
          <SectionHeader num="01" title="LISTA MENADŽERA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-border bg-ink-300">
                  {["IME", "EMAIL", "FAKULTET", "STATUS", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <SkeletonRows /> : managers.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema menadžera</td></tr>
                ) : managers.map((m) => (
                  <ManagerTableRow
                    key={m.id}
                    m={m}
                    isEditOpen={editTarget?.id === m.id}
                    editForm={editForm}
                    onEditFormChange={setEditForm}
                    facultyLabel={facultyLabel}
                    onEdit={openEdit}
                    onToggleActive={setConfirmToggle}
                    onDelete={setDeleteTarget}
                    onSaveEdit={() => editMutation.mutate(m.id)}
                    onCancelEdit={closeEdit}
                    editPending={editMutation.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive ? `Deaktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?` : `Aktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?`}
          description={confirmToggle.isActive ? "Menadžer neće moći da se prijavi na sistem." : "Menadžer će ponovo moći da se prijavi na sistem."}
          confirmLabel={confirmToggle.isActive ? "Deaktiviraj" : "Aktiviraj"}
          danger={confirmToggle.isActive ?? false}
          icon={confirmToggle.isActive ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !confirmToggle.isActive })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Obrisati "${deleteTarget.firstName} ${deleteTarget.lastName}"?`}
          description="Nalog menadžera će biti trajno obrisan. Ova akcija je nepovratna."
          confirmLabel="Obriši"
          danger
          icon={<Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </Layout>
  );
}
