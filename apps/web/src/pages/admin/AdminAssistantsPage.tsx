import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Pagination } from "../../shared/components/shared/Pagination";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Users, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { FilterBar } from "../../features/admin/components/FilterBar";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SearchInput } from "../../shared/components/shared/SearchInput";
import { AssistantTableRow, type AssistantRow, type ActiveRow } from "../../features/admin/components/assistants/AssistantTableRow";
import { AssistantSkeletonRows } from "../../features/admin/components/assistants/AssistantSkeletonRows";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

export default function AdminAssistantsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [activeRow, setActiveRow] = useState<ActiveRow>(null);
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

  const { data: allFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties-all"],
    queryFn: async () => {
      const univsRes = await adminService.getUniversities();
      const univs: University[] = univsRes.data;
      const results = await Promise.all(univs.map((u) => adminService.getFaculties(u.id).then((r) => r.data as Faculty[])));
      return results.flat();
    },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateAssistant(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setConfirmToggle(null); },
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
          title={t("assistants.title")}
          subtitle={t("assistants.subtitle", { count: data?.total ?? "—" })}
        />

        <InfoBanner text={t("assistants.info")} />

        <FilterBar
          universities={universities} faculties={filterFaculties}
          universityId={filterUnivId} facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
        />

        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder={t("assistants.searchPlaceholder")}
          style={{ width: 340 }}
          inputClassName="w-full pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
          iconClassName="text-txt-4"
          clearable={false}
        />

        <section>
          <SectionHeader num="01" title={t("assistants.section")} />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {["IME I PREZIME", "EMAIL", "INSTITUCIJA", "STATUS", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <AssistantSkeletonRows /> : assistants.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("assistants.empty")}</td></tr>
                ) : assistants.map((a) => (
                  <AssistantTableRow
                    key={a.id} a={a} activeRow={activeRow}
                    instForm={instForm} onInstFormChange={setInstForm}
                    universities={universities} instFaculties={instFaculties}
                    allFaculties={allFaculties} allUniversities={universities}
                    onInst={(a) => { setInstForm({ universityId: a.universityId ?? "", facultyId: a.facultyId ?? "" }); setActiveRow({ type: "inst", a }); }}
                    onToggleActive={setConfirmToggle}
                    onSaveInst={() => instMutation.mutate(a.id)}
                    onCancel={() => setActiveRow(null)}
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
          title={confirmToggle.isActive ? t("assistants.confirm.deactivateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName }) : t("assistants.confirm.activateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })}
          description={confirmToggle.isActive ? t("assistants.confirm.deactivateDesc") : t("assistants.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive ? t("assistants.confirm.deactivateLabel") : t("assistants.confirm.activateLabel")}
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
