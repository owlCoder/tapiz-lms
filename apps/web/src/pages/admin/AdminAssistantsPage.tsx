import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Pagination } from "../../shared/components/shared/Pagination";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Users, X, Check, Gear, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { PlanBadge, StatusBadge, Field, iS, PLAN_OPTS, PLAN_LABEL, InfoBanner, FilterBar, SearchBar } from "../../features/admin/components/shared";

interface AssistantRow {
  id: number; firstName: string; lastName: string; email: string;
  isActive: boolean; plan: string; facultyId: number | null; universityId: number | null;
}
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

type ActiveRow = { type: "plan"; a: AssistantRow } | { type: "inst"; a: AssistantRow } | null;

// ── Sub-components ───────────────────────────────────────────────────────────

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

interface PlanFormCellProps {
  form: { plan: string; planExpiresAt: string };
  onChange: (f: { plan: string; planExpiresAt: string }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function PlanFormCell({ form, onChange, onSave, onCancel, isPending }: PlanFormCellProps) {
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-primary-300/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Plan">
          <select className={iS} value={form.plan} onChange={(e) => onChange({ ...form, plan: e.target.value })}>
            {PLAN_OPTS.map((p) => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
          </select>
        </Field>
        <Field label="Ističe (opciono)">
          <input type="date" className={iS} value={form.planExpiresAt} onChange={(e) => onChange({ ...form, planExpiresAt: e.target.value })} />
        </Field>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}

interface InstFormCellProps {
  universities: University[];
  faculties: Faculty[];
  form: { universityId: number | ""; facultyId: number | "" };
  onChange: (f: { universityId: number | ""; facultyId: number | "" }) => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function InstitutionFormCell({ universities, faculties, form, onChange, onSave, onCancel, isPending }: InstFormCellProps) {
  return (
    <td colSpan={5} className="px-5 py-4 bg-ink-200 border-t border-signal-400/40">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Univerzitet">
          <select className={iS} value={form.universityId}
            onChange={(e) => onChange({ universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
            <option value="">— Bez veze —</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </Field>
        {form.universityId && (
          <Field label="Fakultet">
            <select className={iS} value={form.facultyId}
              onChange={(e) => onChange({ ...form, facultyId: e.target.value ? Number(e.target.value) : "" })}>
              <option value="">— Bez fakulteta —</option>
              {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Sačuvaj</Button>
      </div>
    </td>
  );
}

interface AssistantTableRowProps {
  a: AssistantRow;
  activeRow: ActiveRow;
  planForm: { plan: string; planExpiresAt: string };
  onPlanFormChange: (f: { plan: string; planExpiresAt: string }) => void;
  instForm: { universityId: number | ""; facultyId: number | "" };
  onInstFormChange: (f: { universityId: number | ""; facultyId: number | "" }) => void;
  universities: University[];
  instFaculties: Faculty[];
  onPlan: (a: AssistantRow) => void;
  onInst: (a: AssistantRow) => void;
  onToggleActive: (a: AssistantRow) => void;
  onSavePlan: () => void;
  onSaveInst: () => void;
  onCancel: () => void;
  planPending: boolean;
  instPending: boolean;
}
function AssistantTableRow({ a, activeRow, planForm, onPlanFormChange, instForm, onInstFormChange, universities, instFaculties, onPlan, onInst, onToggleActive, onSavePlan, onSaveInst, onCancel, planPending, instPending }: AssistantTableRowProps) {
  const isPlanOpen = activeRow?.type === "plan" && activeRow.a.id === a.id;
  const isInstOpen = activeRow?.type === "inst" && activeRow.a.id === a.id;
  const isActive = isPlanOpen || isInstOpen;

  return (
    <>
      <tr className={`border-t border-border transition-colors ${isActive ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{a.firstName} {a.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{a.email}</td>
        <td className="px-4 py-3"><PlanBadge plan={a.plan} /></td>
        <td className="px-4 py-3"><StatusBadge active={a.isActive} /></td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5 flex-wrap">
            <Button variant={isPlanOpen ? "primary" : "outline-secondary"} size="xs" icon={<Gear size={12} />} onClick={() => isPlanOpen ? onCancel() : onPlan(a)}>Plan</Button>
            <Button variant={isInstOpen ? "primary" : "outline-secondary"} size="xs" icon={<Users size={12} />} onClick={() => isInstOpen ? onCancel() : onInst(a)}>Institucija</Button>
            <Button
              variant={a.isActive ? "outline-danger" : "outline-success"} size="xs"
              icon={a.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(a)}>
              {a.isActive ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
          </div>
        </td>
      </tr>
      {isPlanOpen && (
        <tr className="border-t border-primary-300/30">
          <PlanFormCell
            form={planForm} onChange={onPlanFormChange}
            onSave={onSavePlan} onCancel={onCancel}
            isPending={planPending}
          />
        </tr>
      )}
      {isInstOpen && (
        <tr className="border-t border-signal-400/30">
          <InstitutionFormCell
            universities={universities} faculties={instFaculties}
            form={instForm} onChange={onInstFormChange}
            onSave={onSaveInst} onCancel={onCancel}
            isPending={instPending}
          />
        </tr>
      )}
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminAssistantsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [activeRow, setActiveRow] = useState<ActiveRow>(null);
  const [planForm, setPlanForm] = useState({ plan: "pro", planExpiresAt: "" });
  const [instForm, setInstForm] = useState<{ universityId: number | ""; facultyId: number | "" }>({ universityId: "", facultyId: "" });
  const [confirmToggle, setConfirmToggle] = useState<AssistantRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", page, search, filterUnivId, filterFacId],
    queryFn: () => adminService.getAssistants(page, 25, search, filterUnivId, filterFacId).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: filterFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", filterUnivId],
    queryFn: () => adminService.getFaculties(filterUnivId as number).then((r) => r.data),
    enabled: !!filterUnivId,
  });

  const { data: instFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", instForm.universityId],
    queryFn: () => adminService.getFaculties(instForm.universityId as number).then((r) => r.data),
    enabled: !!instForm.universityId,
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateAssistant(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setConfirmToggle(null); },
  });

  const planMutation = useMutation({
    mutationFn: (aId: number) => adminService.updateAssistantPlan(aId, planForm.plan, planForm.planExpiresAt || null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setActiveRow(null); },
  });

  const instMutation = useMutation({
    mutationFn: (aId: number) => adminService.updateAssistantInstitution(aId, { universityId: instForm.universityId || null, facultyId: instForm.facultyId || null, departmentId: null, chairId: null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setActiveRow(null); },
  });

  const assistants = data?.data ?? [];

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Users size={18} />}
          title="Asistenti"
          subtitle={`Ukupno: ${data?.total ?? "—"} · Plan i institucionalna veza`}
        />

        <InfoBanner text="Pregled svih asistenata sa mogućnošću pretrage, izmene plana, institucije i aktivacije naloga." />

        <FilterBar
          universities={universities}
          faculties={filterFaculties}
          universityId={filterUnivId}
          facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
        />

        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Pretraga po imenu ili email-u..."
          width={340}
        />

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
                {isLoading ? <SkeletonRows /> : assistants.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema asistenata</td></tr>
                ) : assistants.map((a) => (
                  <AssistantTableRow
                    key={a.id}
                    a={a}
                    activeRow={activeRow}
                    planForm={planForm}
                    onPlanFormChange={setPlanForm}
                    instForm={instForm}
                    onInstFormChange={setInstForm}
                    universities={universities}
                    instFaculties={instFaculties}
                    onPlan={(a) => { setPlanForm({ plan: a.plan, planExpiresAt: "" }); setActiveRow({ type: "plan", a }); }}
                    onInst={(a) => { setInstForm({ universityId: a.universityId ?? "", facultyId: a.facultyId ?? "" }); setActiveRow({ type: "inst", a }); }}
                    onToggleActive={setConfirmToggle}
                    onSavePlan={() => planMutation.mutate(a.id)}
                    onSaveInst={() => instMutation.mutate(a.id)}
                    onCancel={() => setActiveRow(null)}
                    planPending={planMutation.isPending}
                    instPending={instMutation.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={data?.totalPages ?? 1}
            totalItems={data?.total}
            pageSize={25}
            onChange={setPage}
          />
        </section>
      </div>

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive ? `Deaktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?` : `Aktivirati ${confirmToggle.firstName} ${confirmToggle.lastName}?`}
          description={confirmToggle.isActive ? "Asistent neće moći da se prijavi na sistem." : "Asistent će ponovo moći da se prijavi na sistem."}
          confirmLabel={confirmToggle.isActive ? "Deaktiviraj" : "Aktiviraj"}
          danger={confirmToggle.isActive}
          icon={confirmToggle.isActive ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !confirmToggle.isActive })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}
    </Layout>
  );
}
