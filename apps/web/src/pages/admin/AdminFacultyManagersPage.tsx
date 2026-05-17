import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Clipboard, Plus, X, Check, Trash, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface FacultyManager { id: number; facultyId: number; email: string; firstName: string; lastName: string; isActive: boolean | null; createdAt: string | null; }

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

const iS = "w-full px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300";
const labelCls = "block font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 mb-1.5";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className={labelCls}>{label}</label>{children}</div>;
}

const EMPTY_FORM = { universityId: "" as number | "", facultyId: "" as number | "", email: "", firstName: "", lastName: "", password: "" };

export default function AdminFacultyManagersPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: managers = [], isLoading } = useQuery<FacultyManager[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", form.universityId],
    queryFn: () => adminService.getFaculties(form.universityId as number).then((r) => r.data),
    enabled: !!form.universityId,
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createFacultyManager({ facultyId: Number(form.facultyId), email: form.email, firstName: form.firstName, lastName: form.lastName, password: form.password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setShowCreate(false); setForm(EMPTY_FORM); },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateFacultyManager(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFacultyManager(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }),
  });

  const facultyLabel = (facId: number) => {
    const f = faculties.find((x) => x.id === facId);
    return f ? f.shortName : `ID ${facId}`;
  };

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          icon={<Clipboard size={18} />}
          title="Faculty Menadžeri"
          subtitle={`${managers.length} menadžera · Upravljanje pristupom po fakultetima`}
          action={
            showCreate ? (
              <Button variant="secondary" icon={<X size={14} />} onClick={() => { setShowCreate(false); setForm(EMPTY_FORM); }}>Zatvori</Button>
            ) : (
              <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreate(true)}>Novi menadžer</Button>
            )
          }
        />

        {/* Inline create form */}
        {showCreate && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="+" title="NOVI FACULTY MENADŽER" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Univerzitet">
                <select className={iS} value={form.universityId}
                  onChange={(e) => setForm({ ...form, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
                  <option value="">— Odaberi univerzitet —</option>
                  {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
                </select>
              </Field>
              <Field label="Fakultet">
                <select className={iS} value={form.facultyId}
                  onChange={(e) => setForm({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}
                  disabled={!form.universityId}>
                  <option value="">— Odaberi fakultet —</option>
                  {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                </select>
              </Field>
              <Field label="Email">
                <input type="email" className={iS} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
              </Field>
              <Field label="Ime">
                <input className={iS} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              </Field>
              <Field label="Prezime">
                <input className={iS} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              </Field>
              <Field label="Lozinka">
                <input type="password" className={iS} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
            </div>
            {createMutation.isError && <p className="text-warn text-xs font-mono">Greška pri kreiranju. Proverite podatke.</p>}
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={() => { setShowCreate(false); setForm(EMPTY_FORM); }}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => createMutation.mutate()} loading={createMutation.isPending}>Kreiraj</Button>
            </div>
          </div>
        )}

        {/* Table */}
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
                {isLoading ? (
                  <SkeletonRows />
                ) : managers.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema menadžera</td></tr>
                ) : managers.map((m) => (
                  <tr key={m.id} className="border-t border-border hover:bg-ink-300/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{m.firstName} {m.lastName}</td>
                    <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{m.email}</td>
                    <td className="px-4 py-3 text-txt-3 text-[12px]">{facultyLabel(m.facultyId)}</td>
                    <td className="px-4 py-3">
                      {m.isActive
                        ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivan</span>
                        : <span className="font-mono text-[9px] tracking-widest uppercase text-warn">Neaktivan</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <Button
                          variant={m.isActive ? "outline-danger" : "outline-success"} size="xs"
                          icon={m.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
                          onClick={() => activateMutation.mutate({ id: m.id, isActive: !m.isActive })}>
                          {m.isActive ? "Deaktiviraj" : "Aktiviraj"}
                        </Button>
                        <Button variant="outline-danger" size="xs" icon={<Trash size={12} />}
                          onClick={() => { if (window.confirm(`Obrisati "${m.firstName} ${m.lastName}"?`)) deleteMutation.mutate(m.id); }}>
                          Obriši
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}
