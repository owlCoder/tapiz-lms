import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import Pagination from "../../shared/components/ui/Pagination";
import { adminService } from "../../features/admin/services/adminService";

interface AssistantRow { id: number; firstName: string; lastName: string; email: string; isActive: boolean; plan: string; facultyId: number | null; universityId: number | null; }
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

type ModalState = { type: "plan"; a: AssistantRow } | { type: "inst"; a: AssistantRow } | null;
const PLANS = ["starter", "pro", "institution"];
const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

function PlanBadge({ plan }: { plan: string }) {
  const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300" : plan === "pro" ? "bg-signal-400/20 text-signal-400" : "bg-ink-400/60 text-txt-4";
  return <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", padding: "2px 8px" }} className={`inline-block font-semibold ${cls}`}>{PLAN_LABEL[plan] ?? plan}</span>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", width: 360, maxWidth: "92vw" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--color-txt-1)" }}>{title}</span>
          <button onClick={onClose} style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
      </div>
    </div>
  );
}

const iS = { background: "var(--color-ink-300)", border: "1px solid var(--color-border)", color: "var(--color-txt-1)", outline: "none" } as const;
const iC = "w-full px-3 py-2 text-sm";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 6 }}>{label}</label>{children}</div>;
}
function Btns({ onCancel, onSave, saving }: { onCancel: () => void; onSave: () => void; saving: boolean }) {
  return (
    <div className="flex gap-2 justify-end pt-1">
      <button onClick={onCancel} style={{ border: "1px solid var(--color-border)", background: "none", color: "var(--color-txt-3)", padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>Odustani</button>
      <button onClick={onSave} disabled={saving} style={{ background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "none", padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.6 : 1 }}>{saving ? "Čuvanje..." : "Sačuvaj"}</button>
    </div>
  );
}

export default function AdminAssistantsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [planForm, setPlanForm] = useState({ plan: "pro", planExpiresAt: "" });
  const [instForm, setInstForm] = useState<{ universityId: number | ""; facultyId: number | "" }>({ universityId: "", facultyId: "" });

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", page, search],
    queryFn: () => adminService.getAssistants(page, 25, search).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", instForm.universityId],
    queryFn: () => adminService.getFaculties(instForm.universityId as number).then((r) => r.data),
    enabled: !!instForm.universityId,
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateAssistant(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "assistants"] }),
  });

  const planMutation = useMutation({
    mutationFn: (aId: number) => adminService.updateAssistantPlan(aId, planForm.plan, planForm.planExpiresAt || null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setModal(null); },
  });

  const instMutation = useMutation({
    mutationFn: (aId: number) => adminService.updateAssistantInstitution(aId, { universityId: instForm.universityId || null, facultyId: instForm.facultyId || null, departmentId: null, chairId: null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setModal(null); },
  });

  const assistants = data?.data ?? [];

  return (
    <Layout>
      <div className="p-6 space-y-5">
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--color-txt-1)" }}>Asistenti</h1>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2, letterSpacing: "0.06em" }}>Ukupno: {data?.total ?? "—"}</p>
        </div>

        <div className="flex items-center gap-3">
          <input type="text" placeholder="Pretraga po imenu ili email-u..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm" style={{ ...iS, width: 300 }} />
          {isLoading && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>Učitavanje...</span>}
        </div>

        <div style={{ border: "1px solid var(--color-border)" }}>
          <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                {["IME I PREZIME", "EMAIL", "PLAN", "STATUS", "AKCIJE"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", color: "var(--color-txt-4)", fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assistants.length === 0 && !isLoading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Nema asistenata</td></tr>
              ) : assistants.map((a) => (
                <tr key={a.id} style={{ borderTop: "1px solid var(--color-border)" }} className="hover:bg-ink-300/50 transition-colors">
                  <td className="px-4 py-3" style={{ fontWeight: 600, color: "var(--color-txt-1)", fontSize: 13 }}>{a.firstName} {a.lastName}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{a.email}</td>
                  <td className="px-4 py-3"><PlanBadge plan={a.plan} /></td>
                  <td className="px-4 py-3">
                    {a.isActive
                      ? <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-signal-400)" }}>Aktivan</span>
                      : <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-warn)" }}>Neaktivan</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      {[
                        { label: "Plan", action: () => { setPlanForm({ plan: a.plan, planExpiresAt: "" }); setModal({ type: "plan", a }); } },
                        { label: "Institucija", action: () => { setInstForm({ universityId: a.universityId ?? "", facultyId: a.facultyId ?? "" }); setModal({ type: "inst", a }); } },
                        { label: a.isActive ? "Deaktiviraj" : "Aktiviraj", action: () => activateMutation.mutate({ id: a.id, isActive: !a.isActive }), danger: a.isActive },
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

        <div className="flex items-center justify-between">
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>Stranica {page} od {data?.totalPages ?? 1}</span>
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onPage={setPage} />
        </div>
      </div>

      {modal?.type === "plan" && (
        <Modal title={`Plan — ${modal.a.firstName} ${modal.a.lastName}`} onClose={() => setModal(null)}>
          <Field label="Plan">
            <select className={iC} style={iS} value={planForm.plan} onChange={(e) => setPlanForm({ ...planForm, plan: e.target.value })}>
              {PLANS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
            </select>
          </Field>
          <Field label="Ističe (opciono)">
            <input type="date" className={iC} style={iS} value={planForm.planExpiresAt} onChange={(e) => setPlanForm({ ...planForm, planExpiresAt: e.target.value })} />
          </Field>
          <Btns onCancel={() => setModal(null)} onSave={() => planMutation.mutate(modal.a.id)} saving={planMutation.isPending} />
        </Modal>
      )}

      {modal?.type === "inst" && (
        <Modal title={`Institucija — ${modal.a.firstName} ${modal.a.lastName}`} onClose={() => setModal(null)}>
          <Field label="Univerzitet">
            <select className={iC} style={iS} value={instForm.universityId}
              onChange={(e) => setInstForm({ universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
              <option value="">— Bez veze —</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </Field>
          {instForm.universityId && (
            <Field label="Fakultet">
              <select className={iC} style={iS} value={instForm.facultyId}
                onChange={(e) => setInstForm({ ...instForm, facultyId: e.target.value ? Number(e.target.value) : "" })}>
                <option value="">— Bez fakulteta —</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
              </select>
            </Field>
          )}
          <Btns onCancel={() => setModal(null)} onSave={() => instMutation.mutate(modal.a.id)} saving={instMutation.isPending} />
        </Modal>
      )}
    </Layout>
  );
}
