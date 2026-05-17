import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Book, Plus, X, Check, Trash, Gear, Edit } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { PlanBadge, Field, iS, PLAN_OPTS, PLAN_LABEL, InfoBanner } from "../../features/admin/components/shared";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; }

type ActiveRow = { type: "edit"; f: Faculty } | { type: "license"; f: Faculty } | null;

// ── Sub-components ───────────────────────────────────────────────────────────

function SkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-4 py-3">
              <Skeleton className={`h-4 ${j === 0 ? "w-48" : j === 1 ? "w-16" : "w-24"}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

interface CreateFormProps {
  form: { name: string; shortName: string };
  onChange: (f: { name: string; shortName: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}
function FacultyCreateForm({ form, onChange, onSave, onCancel, isPending, isError }: CreateFormProps) {
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title="NOVI FAKULTET" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} placeholder="Npr. Fakultet tehničkih nauka" />
        </Field>
        <Field label="Kratko ime">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} placeholder="Npr. FTN" />
        </Field>
      </div>
      {isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju.</p>}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </div>
  );
}

interface EditFormCellProps {
  form: { name: string; shortName: string };
  onChange: (f: { name: string; shortName: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function FacultyEditFormCell({ form, onChange, onSave, onCancel, isPending }: EditFormCellProps) {
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Kratko ime">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}

interface LicenseFormCellProps {
  form: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onChange: (f: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function FacultyLicenseFormCell({ form, onChange, onSave, onCancel, isPending }: LicenseFormCellProps) {
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-signal-400/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Plan">
          <select className={iS} value={form.plan} onChange={(e) => onChange({ ...form, plan: e.target.value })}>
            {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
          </select>
        </Field>
        <Field label="Licenca ističe (opciono)">
          <input type="date" className={iS} value={form.licenseExpiresAt} onChange={(e) => onChange({ ...form, licenseExpiresAt: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3 pt-5">
          <input type="checkbox" id="licActive" checked={form.licenseActive}
            onChange={(e) => onChange({ ...form, licenseActive: e.target.checked })} className="accent-primary-300 w-4 h-4" />
          <label htmlFor="licActive" className="text-sm text-txt-2">Licenca aktivna</label>
        </div>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}

interface FacultyRowProps {
  f: Faculty;
  activeRow: ActiveRow;
  nameForm: { name: string; shortName: string };
  onNameFormChange: (v: { name: string; shortName: string }) => void;
  licForm: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onLicFormChange: (v: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onEdit: (f: Faculty) => void;
  onLicense: (f: Faculty) => void;
  onDelete: (f: Faculty) => void;
  onSaveEdit: () => void;
  onSaveLicense: () => void;
  onCancel: () => void;
  editPending: boolean;
  licensePending: boolean;
}
function FacultyRow({ f, activeRow, nameForm, onNameFormChange, licForm, onLicFormChange, onEdit, onLicense, onDelete, onSaveEdit, onSaveLicense, onCancel, editPending, licensePending }: FacultyRowProps) {
  const isEditOpen = activeRow?.type === "edit" && activeRow.f.id === f.id;
  const isLicenseOpen = activeRow?.type === "license" && activeRow.f.id === f.id;
  const isActive = isEditOpen || isLicenseOpen;

  return (
    <>
      <tr className={`border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{f.name}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{f.shortName}</td>
        <td className="px-4 py-3"><PlanBadge plan={f.plan} /></td>
        <td className="px-4 py-3">
          {f.licenseActive
            ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivna</span>
            : <span className="text-txt-4 text-xs">—</span>}
        </td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancel() : onEdit(f)}>Izmeni</Button>
            <Button variant={isLicenseOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isLicenseOpen ? onCancel() : onLicense(f)}>Licenca</Button>
            <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(f)}>Obriši</Button>
          </div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="border-t border-primary-300/30">
          <FacultyEditFormCell
            form={nameForm} onChange={onNameFormChange}
            onSave={onSaveEdit} onCancel={onCancel}
            isPending={editPending}
          />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="border-t border-signal-400/30">
          <FacultyLicenseFormCell
            form={licForm} onChange={onLicFormChange}
            onSave={onSaveLicense} onCancel={onCancel}
            isPending={licensePending}
          />
        </tr>
      )}
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminFacultiesPage() {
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
  const closeRow = () => setActiveRow(null);

  const selectedUniv = universities.find((u) => u.id === selectedUnivId);

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Book size={18} />}
          title="Fakulteti"
          subtitle={selectedUnivId ? `${faculties.length} fakulteta · ${selectedUniv?.name ?? ""}` : "Odaberi univerzitet za prikaz fakulteta"}
          action={
            selectedUnivId && (
              <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setActiveRow(null); }}>
                {showCreate ? "Zatvori" : "Novi fakultet"}
              </Button>
            )
          }
        />

        <InfoBanner text="Upravljanje fakultetima po univerzitetima — izmena podataka, planova i licenci." />

        <section>
          <SectionHeader num="00" title="ODABIR UNIVERZITETA" />
          <div className="border border-border bg-ink-200 px-4 py-3 flex items-center gap-4">
            <label className="font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 shrink-0">Univerzitet</label>
            <select
              className="flex-1 max-w-xs px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
              value={selectedUnivId ?? ""}
              onChange={(e) => { setSelectedUnivId(e.target.value ? Number(e.target.value) : null); setShowCreate(false); setActiveRow(null); }}
            >
              <option value="">— Odaberi —</option>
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
            <SectionHeader num="01" title="LISTA FAKULTETA" />
            <div className="border border-border">
              <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr className="border-b border-border bg-ink-300">
                    {["NAZIV", "KRATKO", "PLAN", "LICENCA", "AKCIJE"].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? <SkeletonRows cols={5} /> : faculties.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema fakulteta</td></tr>
                  ) : faculties.map((f) => (
                    <FacultyRow
                      key={f.id}
                      f={f}
                      activeRow={activeRow}
                      nameForm={nameForm}
                      onNameFormChange={setNameForm}
                      licForm={licForm}
                      onLicFormChange={setLicForm}
                      onEdit={openEdit}
                      onLicense={openLicense}
                      onDelete={setDeleteTarget}
                      onSaveEdit={() => editMutation.mutate(f.id)}
                      onSaveLicense={() => licenseMutation.mutate(f.id)}
                      onCancel={closeRow}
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
          title={`Obrisati "${deleteTarget.name}"?`}
          description="Ova akcija je nepovratna. Svi podaci vezani za ovaj fakultet biće izgubljeni."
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
