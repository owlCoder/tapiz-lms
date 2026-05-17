import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import Pagination from "../../shared/components/ui/Pagination";
import { adminService } from "../../features/admin/services/adminService";

interface AssistantRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  plan: string;
  facultyId: number | null;
  universityId: number | null;
}
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

type PlanModal = { assistantId: number; plan: string; planExpiresAt: string };
type InstModal = { assistantId: number; universityId: number | ""; facultyId: number | ""; };

const PLANS = ["starter", "pro", "institution"];

export default function AdminAssistantsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [planModal, setPlanModal] = useState<PlanModal | null>(null);
  const [instModal, setInstModal] = useState<InstModal | null>(null);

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
    queryKey: ["admin", "faculties", instModal?.universityId],
    queryFn: () => adminService.getFaculties(instModal!.universityId as number).then((r) => r.data),
    enabled: !!instModal?.universityId,
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      adminService.activateAssistant(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "assistants"] }),
  });

  const planMutation = useMutation({
    mutationFn: (m: PlanModal) =>
      adminService.updateAssistantPlan(m.assistantId, m.plan, m.planExpiresAt || null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setPlanModal(null); },
  });

  const instMutation = useMutation({
    mutationFn: (m: InstModal) =>
      adminService.updateAssistantInstitution(m.assistantId, {
        universityId: m.universityId || null,
        facultyId: m.facultyId || null,
        departmentId: null,
        chairId: null,
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setInstModal(null); },
  });

  const planBadge = (plan: string) => {
    const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300"
      : plan === "pro" ? "bg-signal-400/20 text-signal-400"
      : "bg-ink-300 text-txt-4";
    return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${cls}`}>{plan}</span>;
  };

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Asistenti</h1>

        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Pretraga po imenu ili email-u..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-72 rounded border border-border bg-ink-300 px-3 py-1.5 text-sm text-txt-1 placeholder:text-txt-4"
          />
          {isLoading && <span className="text-xs text-txt-4">Učitavanje...</span>}
        </div>

        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
              <tr>
                <th className="px-4 py-2 text-left">Ime i prezime</th>
                <th className="px-4 py-2 text-left">Email</th>
                <th className="px-4 py-2 text-left">Plan</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Akcije</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((a) => (
                <tr key={a.id} className="border-t border-border hover:bg-ink-300">
                  <td className="px-4 py-2 font-medium text-txt-1">{a.firstName} {a.lastName}</td>
                  <td className="px-4 py-2 text-txt-3">{a.email}</td>
                  <td className="px-4 py-2">{planBadge(a.plan)}</td>
                  <td className="px-4 py-2">
                    {a.isActive
                      ? <span className="text-xs text-green-400">Aktivan</span>
                      : <span className="text-xs text-warn">Neaktivan</span>}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPlanModal({ assistantId: a.id, plan: a.plan, planExpiresAt: "" })}
                        className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                      >
                        Plan
                      </button>
                      <button
                        onClick={() => setInstModal({ assistantId: a.id, universityId: a.universityId ?? "", facultyId: a.facultyId ?? "" })}
                        className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                      >
                        Institucija
                      </button>
                      <button
                        onClick={() => activateMutation.mutate({ id: a.id, isActive: !a.isActive })}
                        className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                      >
                        {a.isActive ? "Deaktiviraj" : "Aktiviraj"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && (data?.data ?? []).length === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-sm text-txt-4">Nema asistenata</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-txt-4">Ukupno: {data?.total ?? 0}</span>
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onPage={setPage} />
        </div>
      </div>

      {/* Plan Modal */}
      {planModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Promeni plan</h3>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Plan</label>
              <select
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={planModal.plan}
                onChange={(e) => setPlanModal({ ...planModal, plan: e.target.value })}
              >
                {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Ističe (opciono)</label>
              <input
                type="date"
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={planModal.planExpiresAt}
                onChange={(e) => setPlanModal({ ...planModal, planExpiresAt: e.target.value })}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setPlanModal(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button
                onClick={() => planMutation.mutate(planModal)}
                disabled={planMutation.isPending}
                className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
              >
                Sačuvaj
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Institution Modal */}
      {instModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Institucionalna veza</h3>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Univerzitet</label>
              <select
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={instModal.universityId}
                onChange={(e) => setInstModal({ ...instModal, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}
              >
                <option value="">— Bez veze —</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
              </select>
            </div>
            {instModal.universityId && (
              <div>
                <label className="block text-xs text-txt-4 mb-1">Fakultet</label>
                <select
                  className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                  value={instModal.facultyId}
                  onChange={(e) => setInstModal({ ...instModal, facultyId: e.target.value ? Number(e.target.value) : "" })}
                >
                  <option value="">— Bez fakulteta —</option>
                  {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                </select>
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setInstModal(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button
                onClick={() => instMutation.mutate(instModal)}
                disabled={instMutation.isPending}
                className="rounded bg-primary-300 px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
              >
                Sačuvaj
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
