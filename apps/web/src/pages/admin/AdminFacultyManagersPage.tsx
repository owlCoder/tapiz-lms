import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface FacultyManager { id: number; facultyId: number; email: string; firstName: string; lastName: string; isActive: boolean | null; createdAt: string | null; }

const iS = { background: "var(--color-ink-300)", border: "1px solid var(--color-border)", color: "var(--color-txt-1)", outline: "none" } as const;
const iC = "w-full px-3 py-2 text-sm";

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", width: 400, maxWidth: "92vw" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--color-txt-1)" }}>{title}</span>
          <button onClick={onClose} style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 6 }}>{label}</label>{children}</div>;
}
function Btns({ onCancel, onSave, saving, saveLabel = "Sačuvaj" }: { onCancel: () => void; onSave: () => void; saving: boolean; saveLabel?: string }) {
  return (
    <div className="flex gap-2 justify-end pt-1">
      <button onClick={onCancel} style={{ border: "1px solid var(--color-border)", background: "none", color: "var(--color-txt-3)", padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>Odustani</button>
      <button onClick={onSave} disabled={saving} style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.6 : 1 }}>{saving ? "Čuvanje..." : saveLabel}</button>
    </div>
  );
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

  // Build faculty name lookup from all faculties cached
  const facultyName = (facId: number) => {
    const found = faculties.find((f) => f.id === facId);
    return found ? `${found.shortName}` : `ID ${facId}`;
  };

  return (
    <Layout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--color-txt-1)" }}>Faculty Menadžeri</h1>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2, letterSpacing: "0.06em" }}>{managers.length} menadžera</p>
          </div>
          <button onClick={() => { setForm(EMPTY_FORM); setShowCreate(true); }}
            style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "8px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
            + Novi menadžer
          </button>
        </div>

        {isLoading && <div style={{ color: "var(--color-txt-4)", fontSize: 13, fontFamily: "var(--font-mono)" }}>Učitavanje...</div>}

        <div style={{ border: "1px solid var(--color-border)" }}>
          <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                {["IME", "EMAIL", "FAKULTET", "STATUS", "AKCIJE"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", color: "var(--color-txt-4)", fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {managers.length === 0 && !isLoading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Nema menadžera</td></tr>
              ) : managers.map((m) => (
                <tr key={m.id} style={{ borderTop: "1px solid var(--color-border)" }} className="hover:bg-ink-300/50 transition-colors">
                  <td className="px-4 py-3" style={{ fontWeight: 600, color: "var(--color-txt-1)", fontSize: 13 }}>{m.firstName} {m.lastName}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{m.email}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontSize: 12 }}>{facultyName(m.facultyId)}</td>
                  <td className="px-4 py-3">
                    {m.isActive
                      ? <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-signal-400)" }}>Aktivan</span>
                      : <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-warn)" }}>Neaktivan</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => activateMutation.mutate({ id: m.id, isActive: !m.isActive })}
                        style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border)", color: m.isActive ? "var(--color-warn)" : "var(--color-txt-2)", padding: "4px 10px", fontSize: 11, cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget.style.color = m.isActive ? "var(--color-bad)" : "var(--color-txt-1)")}
                        onMouseLeave={e => (e.currentTarget.style.color = m.isActive ? "var(--color-warn)" : "var(--color-txt-2)")}>
                        {m.isActive ? "Deaktiviraj" : "Aktiviraj"}
                      </button>
                      <button onClick={() => { if (window.confirm(`Obrisati "${m.firstName} ${m.lastName}"?`)) deleteMutation.mutate(m.id); }}
                        style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border)", color: "var(--color-warn)", padding: "4px 10px", fontSize: 11, cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget.style.color = "var(--color-bad)")}
                        onMouseLeave={e => (e.currentTarget.style.color = "var(--color-warn)")}>
                        Obriši
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <Modal title="Novi faculty menadžer" onClose={() => setShowCreate(false)}>
          <Field label="Univerzitet">
            <select className={iC} style={iS} value={form.universityId}
              onChange={(e) => setForm({ ...form, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
              <option value="">— Odaberi univerzitet —</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </Field>
          {form.universityId && (
            <Field label="Fakultet">
              <select className={iC} style={iS} value={form.facultyId}
                onChange={(e) => setForm({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}>
                <option value="">— Odaberi fakultet —</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Email">
            <input type="email" className={iC} style={iS} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
          </Field>
          <Field label="Ime">
            <input className={iC} style={iS} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </Field>
          <Field label="Prezime">
            <input className={iC} style={iS} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </Field>
          <Field label="Lozinka">
            <input type="password" className={iC} style={iS} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          {createMutation.isError && <p style={{ color: "var(--color-warn)", fontSize: 12 }}>Greška pri kreiranju. Proverite podatke.</p>}
          <Btns onCancel={() => setShowCreate(false)} onSave={() => createMutation.mutate()} saving={createMutation.isPending} saveLabel="Kreiraj" />
        </Modal>
      )}
    </Layout>
  );
}
