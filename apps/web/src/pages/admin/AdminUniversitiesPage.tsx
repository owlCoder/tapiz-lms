import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { adminService } from "../../features/admin/services/adminService";

interface University {
  id: number;
  name: string;
  shortName: string;
  city: string | null;
  plan: string;
  licenseActive: boolean | null;
  licenseExpiresAt: string | null;
  isActive: boolean | null;
}

type ModalState =
  | { type: "create" }
  | { type: "edit"; univ: University }
  | { type: "license"; univ: University }
  | null;

const PLAN_OPTS = ["starter", "pro", "institution"];
const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

function PlanBadge({ plan }: { plan: string }) {
  const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300"
    : plan === "pro" ? "bg-signal-400/20 text-signal-400"
    : "bg-ink-400/60 text-txt-4";
  return (
    <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", padding: "2px 8px", border: "1px solid", borderColor: "transparent" }}
      className={`inline-block font-semibold ${cls}`}>
      {PLAN_LABEL[plan] ?? plan}
    </span>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", width: 380, maxWidth: "92vw" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--color-txt-1)" }}>{title}</span>
          <button onClick={onClose} style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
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

const inputCls = "w-full px-3 py-2 text-sm" as const;
const inputStyle = { background: "var(--color-ink-300)", border: "1px solid var(--color-border)", color: "var(--color-txt-1)", outline: "none" } as const;

function ModalButtons({ onCancel, onSave, saving }: { onCancel: () => void; onSave: () => void; saving: boolean }) {
  return (
    <div className="flex gap-2 justify-end pt-1">
      <button onClick={onCancel} style={{ border: "1px solid var(--color-border)", background: "none", color: "var(--color-txt-3)", padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>
        Odustani
      </button>
      <button onClick={onSave} disabled={saving} style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.6 : 1 }}>
        {saving ? "Čuvanje..." : "Sačuvaj"}
      </button>
    </div>
  );
}

export default function AdminUniversitiesPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<ModalState>(null);
  const [form, setForm] = useState({ name: "", shortName: "", city: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });

  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => adminService.createUniversity({ name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setModal(null); },
  });

  const updateMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { name: form.name, shortName: form.shortName, city: form.city || null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setModal(null); },
  });

  const licenseMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { plan: licForm.plan } as any),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "universities"] }); setModal(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUniversity(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "universities"] }),
  });

  const openCreate = () => { setForm({ name: "", shortName: "", city: "" }); setModal({ type: "create" }); };
  const openEdit = (u: University) => { setForm({ name: u.name, shortName: u.shortName, city: u.city ?? "" }); setModal({ type: "edit", univ: u }); };
  const openLicense = (u: University) => { setLicForm({ plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" }); setModal({ type: "license", univ: u }); };

  return (
    <Layout>
      <div className="p-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--color-txt-1)" }}>Univerziteti</h1>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2, letterSpacing: "0.06em" }}>
              {universities.length} {universities.length === 1 ? "univerzitet" : "univerziteta"}
            </p>
          </div>
          <button
            onClick={openCreate}
            style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "8px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: "0.04em" }}
          >
            + Novi univerzitet
          </button>
        </div>

        {/* Table */}
        <div style={{ border: "1px solid var(--color-border)" }}>
          <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                {["NAZIV", "KRATKO", "GRAD", "PLAN", "LICENCA", "AKCIJE"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left"
                    style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", color: "var(--color-txt-4)", fontWeight: 600 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Učitavanje...</td></tr>
              ) : universities.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Nema univerziteta</td></tr>
              ) : universities.map((u) => (
                <tr key={u.id} style={{ borderTop: "1px solid var(--color-border)" }}
                  className="group hover:bg-ink-300/50 transition-colors">
                  <td className="px-4 py-3" style={{ fontWeight: 600, color: "var(--color-txt-1)", fontSize: 13 }}>{u.name}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{u.shortName}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontSize: 12 }}>{u.city ?? "—"}</td>
                  <td className="px-4 py-3"><PlanBadge plan={u.plan} /></td>
                  <td className="px-4 py-3">
                    {u.licenseActive
                      ? <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-signal-400)" }}>Aktivna</span>
                      : <span style={{ color: "var(--color-txt-4)", fontSize: 12 }}>—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      {[
                        { label: "Izmeni", action: () => openEdit(u) },
                        { label: "Licenca", action: () => openLicense(u) },
                        { label: "Obriši", action: () => { if (window.confirm(`Obrisati "${u.name}"?`)) deleteMutation.mutate(u.id); }, danger: true },
                      ].map(({ label, action, danger }) => (
                        <button key={label} onClick={action}
                          style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border)", color: danger ? "var(--color-warn)" : "var(--color-txt-2)", padding: "4px 10px", fontSize: 11, cursor: "pointer" }}
                          onMouseEnter={e => (e.currentTarget.style.color = danger ? "var(--color-bad)" : "var(--color-txt-1)")}
                          onMouseLeave={e => (e.currentTarget.style.color = danger ? "var(--color-warn)" : "var(--color-txt-2)")}
                        >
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
      </div>

      {/* Create Modal */}
      {modal?.type === "create" && (
        <Modal title="Novi univerzitet" onClose={() => setModal(null)}>
          <Field label="Naziv">
            <input className={inputCls} style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Npr. Univerzitet u Novom Sadu" />
          </Field>
          <Field label="Kratko ime">
            <input className={inputCls} style={inputStyle} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder="Npr. UNS" />
          </Field>
          <Field label="Grad (opciono)">
            <input className={inputCls} style={inputStyle} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Npr. Novi Sad" />
          </Field>
          <ModalButtons onCancel={() => setModal(null)} onSave={() => createMutation.mutate()} saving={createMutation.isPending} />
          {createMutation.isError && <p style={{ color: "var(--color-warn)", fontSize: 12 }}>Greška pri kreiranju.</p>}
        </Modal>
      )}

      {/* Edit Modal */}
      {modal?.type === "edit" && (
        <Modal title="Izmena univerziteta" onClose={() => setModal(null)}>
          <Field label="Naziv">
            <input className={inputCls} style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Kratko ime">
            <input className={inputCls} style={inputStyle} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
          </Field>
          <Field label="Grad (opciono)">
            <input className={inputCls} style={inputStyle} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </Field>
          <ModalButtons onCancel={() => setModal(null)} onSave={() => updateMutation.mutate(modal.univ.id)} saving={updateMutation.isPending} />
        </Modal>
      )}

      {/* License Modal */}
      {modal?.type === "license" && (
        <Modal title="Plan & licenca" onClose={() => setModal(null)}>
          <Field label="Plan">
            <select className={inputCls} style={inputStyle} value={licForm.plan} onChange={(e) => setLicForm({ ...licForm, plan: e.target.value })}>
              {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
            </select>
          </Field>
          <Field label="Ističe (opciono)">
            <input type="date" className={inputCls} style={inputStyle} value={licForm.licenseExpiresAt} onChange={(e) => setLicForm({ ...licForm, licenseExpiresAt: e.target.value })} />
          </Field>
          <ModalButtons onCancel={() => setModal(null)} onSave={() => licenseMutation.mutate(modal.univ.id)} saving={licenseMutation.isPending} />
        </Modal>
      )}
    </Layout>
  );
}
