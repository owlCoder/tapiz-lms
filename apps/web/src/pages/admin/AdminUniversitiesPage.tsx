import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Layers, Plus, X, Check, Edit, Trash, Gear } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { PlanBadge, Field, iS, PLAN_OPTS, PLAN_LABEL, InfoBanner } from "../../features/admin/components/shared";

interface University {
  id: number; name: string; shortName: string; city: string | null;
  plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; isActive: boolean | null;
}

type ActiveRow = { type: "edit"; u: University } | { type: "license"; u: University } | null;

// ── Sub-components ───────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[48, 16, 24, 16, 16, 28].map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 w-${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

interface CreateFormProps {
  form: { name: string; shortName: string; city: string };
  onChange: (f: { name: string; shortName: string; city: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
  isError: boolean;
}
function UniversityCreateForm({ form, onChange, onSave, onCancel, isPending, isError }: CreateFormProps) {
  return (
    <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
      <SectionHeader num="+" title="NOVI UNIVERZITET" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} placeholder="Npr. Univerzitet u Novom Sadu" />
        </Field>
        <Field label="Kratko ime">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} placeholder="Npr. UNS" />
        </Field>
        <Field label="Grad (opciono)">
          <input className={iS} value={form.city} onChange={(e) => onChange({ ...form, city: e.target.value })} placeholder="Npr. Novi Sad" />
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

interface EditFormProps {
  form: { name: string; shortName: string; city: string };
  onChange: (f: { name: string; shortName: string; city: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function UniversityEditForm({ form, onChange, onSave, onCancel, isPending }: EditFormProps) {
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Naziv">
          <input className={iS} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Kratko ime">
          <input className={iS} value={form.shortName} onChange={(e) => onChange({ ...form, shortName: e.target.value })} />
        </Field>
        <Field label="Grad (opciono)">
          <input className={iS} value={form.city} onChange={(e) => onChange({ ...form, city: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}

interface LicenseFormProps {
  form: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onChange: (f: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function UniversityLicenseForm({ form, onChange, onSave, onCancel, isPending }: LicenseFormProps) {
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-signal-400/40">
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

interface UniversityRowProps {
  u: University;
  activeRow: ActiveRow;
  editForm: { name: string; shortName: string; city: string };
  onEditFormChange: (f: { name: string; shortName: string; city: string }) => void;
  licForm: { plan: string; licenseActive: boolean; licenseExpiresAt: string };
  onLicFormChange: (f: { plan: string; licenseActive: boolean; licenseExpiresAt: string }) => void;
  onEdit: (u: University) => void;
  onLicense: (u: University) => void;
  onDelete: (u: University) => void;
  onSaveEdit: () => void;
  onSaveLicense: () => void;
  onCancel: () => void;
  editPending: boolean;
  licensePending: boolean;
}
function UniversityRow({ u, activeRow, editForm, onEditFormChange, licForm, onLicFormChange, onEdit, onLicense, onDelete, onSaveEdit, onSaveLicense, onCancel, editPending, licensePending }: UniversityRowProps) {
  const isEditOpen = activeRow?.type === "edit" && activeRow.u.id === u.id;
  const isLicenseOpen = activeRow?.type === "license" && activeRow.u.id === u.id;
  const isActive = isEditOpen || isLicenseOpen;

  return (
    <>
      <tr className={`border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{u.name}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{u.shortName}</td>
        <td className="px-4 py-3 text-txt-3 text-[12px]">{u.city ?? "—"}</td>
        <td className="px-4 py-3"><PlanBadge plan={u.plan} /></td>
        <td className="px-4 py-3">
          {u.licenseActive
            ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivna</span>
            : <span className="text-txt-4 text-xs">—</span>}
        </td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isEditOpen ? "primary" : "outline-secondary"} size="xs" icon={<Edit size={12} />} onClick={() => isEditOpen ? onCancel() : onEdit(u)}>Izmeni</Button>
            <Button variant={isLicenseOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isLicenseOpen ? onCancel() : onLicense(u)}>Licenca</Button>
            <Button variant="outline-danger" size="xs" icon={<Trash size={12} />} onClick={() => onDelete(u)}>Obriši</Button>
          </div>
        </td>
      </tr>
      {isEditOpen && (
        <tr className="border-t border-primary-300/30">
          <UniversityEditForm
            form={editForm} onChange={onEditFormChange}
            onSave={onSaveEdit} onCancel={onCancel}
            isPending={editPending}
          />
        </tr>
      )}
      {isLicenseOpen && (
        <tr className="border-t border-signal-400/30">
          <UniversityLicenseForm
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

export default function AdminUniversitiesPage() {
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
  const closeRow = () => setActiveRow(null);

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Layers size={18} />}
          title="Univerziteti"
          subtitle={`${universities.length} ${universities.length === 1 ? "univerzitet" : "univerziteta"} · Upravljanje licencama i planovima`}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setActiveRow(null); }}>
              {showCreate ? "Zatvori" : "Novi univerzitet"}
            </Button>
          }
        />

        <InfoBanner text="Pregled svih univerziteta sa upravljanjem podacima, planovima i licencama." />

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
          <SectionHeader num="01" title="LISTA UNIVERZITETA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-border bg-ink-300">
                  {["NAZIV", "KRATKO", "GRAD", "PLAN", "LICENCA", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <SkeletonRows /> : universities.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema univerziteta</td></tr>
                ) : universities.map((u) => (
                  <UniversityRow
                    key={u.id}
                    u={u}
                    activeRow={activeRow}
                    editForm={form}
                    onEditFormChange={setForm}
                    licForm={licForm}
                    onLicFormChange={setLicForm}
                    onEdit={openEdit}
                    onLicense={openLicense}
                    onDelete={setDeleteTarget}
                    onSaveEdit={() => updateMutation.mutate(u.id)}
                    onSaveLicense={() => licenseMutation.mutate(u.id)}
                    onCancel={closeRow}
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
          title={`Obrisati "${deleteTarget.name}"?`}
          description="Ova akcija je nepovratna. Svi podaci vezani za ovaj univerzitet biće izgubljeni."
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
