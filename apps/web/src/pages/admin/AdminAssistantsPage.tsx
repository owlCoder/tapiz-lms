import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import Pagination from "../../shared/components/ui/Pagination";
import { Users, X, Check, Gear, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";

interface AssistantRow { id: number; firstName: string; lastName: string; email: string; isActive: boolean; plan: string; facultyId: number | null; universityId: number | null; }
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

type InlineForm = { type: "plan"; a: AssistantRow } | { type: "inst"; a: AssistantRow } | null;
const PLANS = ["starter", "pro", "institution"];
const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

function PlanBadge({ plan }: { plan: string }) {
  const cls = plan === "institution" ? "bg-primary-300/20 text-primary-300" : plan === "pro" ? "bg-signal-400/20 text-signal-400" : "bg-ink-400/60 text-txt-4";
  return <span className={`inline-block font-semibold font-mono text-[9px] tracking-widest uppercase px-2 py-0.5 ${cls}`}>{PLAN_LABEL[plan] ?? plan}</span>;
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[48, 40, 20, 16, 32].map((w, j) => (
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

export default function AdminAssistantsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [inlineForm, setInlineForm] = useState<InlineForm>(null);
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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setInlineForm(null); },
  });

  const instMutation = useMutation({
    mutationFn: (aId: number) => adminService.updateAssistantInstitution(aId, { universityId: instForm.universityId || null, facultyId: instForm.facultyId || null, departmentId: null, chairId: null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setInlineForm(null); },
  });

  const assistants = data?.data ?? [];

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          icon={<Users size={18} />}
          title="Asistenti"
          subtitle={`Ukupno: ${data?.total ?? "—"} · Plan i institucionalna veza`}
          action={inlineForm && <Button variant="secondary" icon={<X size={14} />} onClick={() => setInlineForm(null)}>Zatvori</Button>}
        />

        {/* Inline plan form */}
        {inlineForm?.type === "plan" && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="★" title={`PLAN — ${inlineForm.a.firstName} ${inlineForm.a.lastName}`} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Plan">
                <select className={iS} value={planForm.plan} onChange={(e) => setPlanForm({ ...planForm, plan: e.target.value })}>
                  {PLANS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
                </select>
              </Field>
              <Field label="Ističe (opciono)">
                <input type="date" className={iS} value={planForm.planExpiresAt} onChange={(e) => setPlanForm({ ...planForm, planExpiresAt: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={() => setInlineForm(null)}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => planMutation.mutate(inlineForm.a.id)} loading={planMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Inline institution form */}
        {inlineForm?.type === "inst" && (
          <div className="border-2 border-signal-400/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="🏛" title={`INSTITUCIJA — ${inlineForm.a.firstName} ${inlineForm.a.lastName}`} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Univerzitet">
                <select className={iS} value={instForm.universityId}
                  onChange={(e) => setInstForm({ universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
                  <option value="">— Bez veze —</option>
                  {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
                </select>
              </Field>
              {instForm.universityId && (
                <Field label="Fakultet">
                  <select className={iS} value={instForm.facultyId}
                    onChange={(e) => setInstForm({ ...instForm, facultyId: e.target.value ? Number(e.target.value) : "" })}>
                    <option value="">— Bez fakulteta —</option>
                    {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                  </select>
                </Field>
              )}
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={() => setInlineForm(null)}>Odustani</Button>
              <Button variant="primary" icon={<Check size={14} />} onClick={() => instMutation.mutate(inlineForm.a.id)} loading={instMutation.isPending}>Sačuvaj</Button>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Pretraga po imenu ili email-u..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
            style={{ width: 300 }}
          />
        </div>

        {/* Table */}
        <section>
          <SectionHeader num="01" title="LISTA ASISTENATA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-border bg-ink-300">
                  {["IME I PREZIME", "EMAIL", "PLAN", "STATUS", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <SkeletonRows />
                ) : assistants.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema asistenata</td></tr>
                ) : assistants.map((a) => (
                  <tr key={a.id} className="border-t border-border hover:bg-ink-300/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
                    <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{a.email}</td>
                    <td className="px-4 py-3"><PlanBadge plan={a.plan} /></td>
                    <td className="px-4 py-3">
                      {a.isActive
                        ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivan</span>
                        : <span className="font-mono text-[9px] tracking-widest uppercase text-warn">Neaktivan</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 flex-wrap">
                        <Button variant="outline-secondary" size="xs" icon={<Gear size={12} />}
                          onClick={() => { setPlanForm({ plan: a.plan, planExpiresAt: "" }); setInlineForm({ type: "plan", a }); }}>
                          Plan
                        </Button>
                        <Button variant="outline-secondary" size="xs" icon={<Users size={12} />}
                          onClick={() => { setInstForm({ universityId: a.universityId ?? "", facultyId: a.facultyId ?? "" }); setInlineForm({ type: "inst", a }); }}>
                          Institucija
                        </Button>
                        <Button
                          variant={a.isActive ? "outline-danger" : "outline-success"} size="xs"
                          icon={a.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
                          onClick={() => activateMutation.mutate({ id: a.id, isActive: !a.isActive })}>
                          {a.isActive ? "Deaktiviraj" : "Aktiviraj"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="font-mono text-[10px] text-txt-4">Stranica {page} od {data?.totalPages ?? 1}</span>
            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPage={setPage} />
          </div>
        </section>
      </div>
    </Layout>
  );
}
