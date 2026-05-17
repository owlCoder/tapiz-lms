import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Pagination } from "../../shared/components/shared/Pagination";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Users, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { InfoBanner, FilterBar, SearchBar } from "../../features/admin/components/shared";
import { AssistantTableRow, type AssistantRow, type ActiveRow } from "../../features/admin/components/assistants/AssistantTableRow";
import { AssistantSkeletonRows } from "../../features/admin/components/assistants/AssistantSkeletonRows";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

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
          subtitle={`Licencni plan i institucionalna veza · ${data?.total ?? "—"} član/ova nastavnog osoblja`}
        />

        <InfoBanner text="Pregled svih asistenata sa mogućnošću pretrage, izmene licencnog plana, institucije i aktivacije naloga." />

        <FilterBar
          universities={universities} faculties={filterFaculties}
          universityId={filterUnivId} facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
        />

        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Pretraga po imenu ili email-u..." width={340} />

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
                {isLoading ? <AssistantSkeletonRows /> : assistants.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema asistenata</td></tr>
                ) : assistants.map((a) => (
                  <AssistantTableRow
                    key={a.id} a={a} activeRow={activeRow}
                    planForm={planForm} onPlanFormChange={setPlanForm}
                    instForm={instForm} onInstFormChange={setInstForm}
                    universities={universities} instFaculties={instFaculties}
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
          <Pagination page={page} totalPages={data?.totalPages ?? 1} totalItems={data?.total} pageSize={25} onChange={setPage} />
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
