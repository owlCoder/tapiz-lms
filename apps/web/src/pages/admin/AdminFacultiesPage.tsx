import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; plan: string; licenseActive: boolean | null; licenseExpiresAt: string | null; }

const PLAN_OPTS = ["starter", "pro", "institution"];
const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

function PlanBadge({ plan }: { plan: string }) {
  const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300"
    : plan === "pro" ? "bg-signal-400/20 text-signal-400"
    : "bg-ink-400/60 text-txt-4";
  return <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", padding: "2px 8px" }} className={`inline-block font-semibold ${cls}`}>{PLAN_LABEL[plan] ?? plan}</span>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", width: 380, maxWidth: "92vw" }}>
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
  return (
    <div>
      <label style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 6 }}>{label}</label>
      {children}
    </div>
  );
}

const iS = { background: "var(--color-ink-300)", border: "1px solid var(--color-border)", color: "var(--color-txt-1)", outline: "none" } as const;
const iC = "w-full px-3 py-2 text-sm";

function Btns({ onCancel, onSave, saving }: { onCancel: () => void; onSave: () => void; saving: boolean }) {
  return (
    <div className="flex gap-2 justify-end pt-1">
      <button onClick={onCancel} style={{ border: "1px solid var(--color-border)", background: "none", color: "var(--color-txt-3)", padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>Odustani</button>
      <button onClick={onSave} disabled={saving} style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.6 : 1 }}>
        {saving ? "Čuvanje..." : "Sačuvaj"}
      </button>
    </div>
  );
}

type ModalState = { type: "create" } | { type: "license"; fac: Faculty } | null;

export default function AdminFacultiesPage() {
  const qc = useQueryClient();
  const [selectedUnivId, setSelectedUnivId] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [createForm, setCreateForm] = useState({ name: "", shortName: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });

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
    mutationFn: () => adminService.createFaculty({ universityId: selectedUnivId!, name: createForm.name, shortName: createForm.shortName }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setModal(null); },
  });

  const licenseMutation = useMutation({
    mutationFn: (facId: number) => adminService.setFacultyLicense(facId, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculties"] }); setModal(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "faculties"] }),
  });

  return (
    <Layout>
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--color-txt-1)" }}>Fakulteti</h1>
            {selectedUnivId && <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2, letterSpacing: "0.06em" }}>{faculties.length} fakulteta</p>}
          </div>
          {selectedUnivId && (
            <button onClick={() => { setCreateForm({ name: "", shortName: "" }); setModal({ type: "create" }); }}
              style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "8px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
              + Novi fakultet
            </button>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <label style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)" }}>Univerzitet</label>
          <select className="px-3 py-2 text-sm" style={{ ...iS, minWidth: 260 }}
            value={selectedUnivId ?? ""}
            onChange={(e) => setSelectedUnivId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">— Odaberi —</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </div>

        {selectedUnivId && (
          <div style={{ border: "1px solid var(--color-border)" }}>
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                  {["NAZIV", "KRATKO", "PLAN", "LICENCA", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left"
                      style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", color: "var(--color-txt-4)", fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Učitavanje...</td></tr>
                ) : faculties.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Nema fakulteta</td></tr>
                ) : faculties.map((f) => (
                  <tr key={f.id} style={{ borderTop: "1px solid var(--color-border)" }} className="hover:bg-ink-300/50 transition-colors">
                    <td className="px-4 py-3" style={{ fontWeight: 600, color: "var(--color-txt-1)", fontSize: 13 }}>{f.name}</td>
                    <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{f.shortName}</td>
                    <td className="px-4 py-3"><PlanBadge plan={f.plan} /></td>
                    <td className="px-4 py-3">
                      {f.licenseActive
                        ? <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-signal-400)" }}>Aktivna</span>
                        : <span style={{ color: "var(--color-txt-4)", fontSize: 12 }}>—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        {[
                          { label: "Licenca", action: () => { setLicForm({ plan: f.plan, licenseActive: f.licenseActive ?? false, licenseExpiresAt: f.licenseExpiresAt?.slice(0, 10) ?? "" }); setModal({ type: "license", fac: f }); } },
                          { label: "Obriši", action: () => { if (window.confirm(`Obrisati "${f.name}"?`)) deleteMutation.mutate(f.id); }, danger: true },
                        ].map(({ label, action, danger }) => (
                          <button key={label} onClick={action}
                            style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border)", color: danger ? "var(--color-warn)" : "var(--color-txt-2)", padding: "4px 10px", fontSize: 11, cursor: "pointer" }}
                            onMouseEnter={e => (e.currentTarget.style.color = danger ? "var(--color-bad)" : "var(--color-txt-1)")}
                            onMouseLeave={e => (e.currentTarget.style.color = danger ? "var(--color-warn)" : "var(--color-txt-2)")}>
                            {label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === "create" && (
        <Modal title="Novi fakultet" onClose={() => setModal(null)}>
          <Field label="Naziv"><input className={iC} style={iS} value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder="Npr. Fakultet tehničkih nauka" /></Field>
          <Field label="Kratko ime"><input className={iC} style={iS} value={createForm.shortName} onChange={(e) => setCreateForm({ ...createForm, shortName: e.target.value })} placeholder="Npr. FTN" /></Field>
          <Btns onCancel={() => setModal(null)} onSave={() => createMutation.mutate()} saving={createMutation.isPending} />
        </Modal>
      )}

      {modal?.type === "license" && (
        <Modal title={`Licenca — ${modal.fac.shortName}`} onClose={() => setModal(null)}>
          <Field label="Plan">
            <select className={iC} style={iS} value={licForm.plan} onChange={(e) => setLicForm({ ...licForm, plan: e.target.value })}>
              {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
            </select>
          </Field>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="licActive" checked={licForm.licenseActive} onChange={(e) => setLicForm({ ...licForm, licenseActive: e.target.checked })} className="accent-primary-300" />
            <label htmlFor="licActive" style={{ fontSize: 13, color: "var(--color-txt-2)" }}>Licenca aktivna</label>
          </div>
          <Field label="Ističe (opciono)">
            <input type="date" className={iC} style={iS} value={licForm.licenseExpiresAt} onChange={(e) => setLicForm({ ...licForm, licenseExpiresAt: e.target.value })} />
          </Field>
          <Btns onCancel={() => setModal(null)} onSave={() => licenseMutation.mutate(modal.fac.id)} saving={licenseMutation.isPending} />
        </Modal>
      )}
    </Layout>
  );
}
