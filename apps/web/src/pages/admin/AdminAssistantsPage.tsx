import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../../shared/hooks/useToast";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, Check, ConfirmDialog, Select, SidePanel, UserCheck, UserMinus, Users, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { Pagination } from "../../shared/components/shared/Pagination";
import { adminService, AdminSearchInput, FilterBar, InfoBanner, Field, adminInputClass as iS, useAllFaculties, useUniversities, useFacultiesByUniversity } from "../../features/admin";
import { AssistantTableRow, type AssistantRow } from "../../features/admin";
import { AssistantSkeletonRows } from "../../features/admin";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";

interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

export default function AdminAssistantsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [instTarget, setInstTarget] = useState<AssistantRow | null>(null);
  const [instForm, setInstForm] = useState<{ universityId: number | ""; facultyId: number | "" }>({ universityId: "", facultyId: "" });
  const [confirmToggle, setConfirmToggle] = useState<AssistantRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", page, search, filterUnivId, filterFacId],
    queryFn: () => adminService.getAssistants(page, 25, search, filterUnivId, filterFacId).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useUniversities();

  const { data: filterFaculties = [] } = useFacultiesByUniversity(filterUnivId || null);

  const { data: instFaculties = [] } = useFacultiesByUniversity(instForm.universityId || null);

  const { data: allFaculties = [] } = useAllFaculties();

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateAssistant(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setConfirmToggle(null); },
    onError: () => showToast(t("assistants.toasts.toggleError"), false),
  });

  const instMutation = useMutation({
    mutationFn: (aId: number) => adminService.updateAssistantInstitution(aId, { universityId: instForm.universityId || null, facultyId: instForm.facultyId || null, departmentId: null, chairId: null }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setInstTarget(null); },
  });

  const openInst = (a: AssistantRow) => {
    setInstForm({ universityId: a.universityId ?? "", facultyId: a.facultyId ?? "" });
    setInstTarget(a);
  };

  const assistants = data?.data ?? [];

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<Users size={18} />}
          title={t("assistants.title")}
          subtitle={t("assistants.subtitle", { count: data?.total ?? "-" })}
          aside={<InfoBanner text={t("assistants.info")} />}
        />

        <FilterBar
          universities={universities} faculties={filterFaculties}
          universityId={filterUnivId} facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
        />

        <AdminSearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder={t("assistants.searchPlaceholder")}
        />

        <section>
          <SectionHeader title={t("assistants.section")} />
          <div className="rounded-lg overflow-hidden border border-border">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {[t("assistants.columns.name"), t("assistants.columns.email"), t("assistants.columns.institution"), t("assistants.columns.status"), t("assistants.columns.actions")].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <AssistantSkeletonRows /> : assistants.length === 0 ? (
                  <tr><td colSpan={5} className="px-3 py-6">
                    <TableEmptyState size="compact" glyph="people" message={t("assistants.empty")} />
                  </td></tr>
                ) : assistants.map((a) => (
                  <AssistantTableRow
                    key={a.id} a={a}
                    allFaculties={allFaculties} allUniversities={universities}
                    onInst={openInst}
                    onToggleActive={setConfirmToggle}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={data?.totalPages ?? 1} totalItems={data?.total} pageSize={25} onChange={setPage} />
        </section>
      </div>

      <SidePanel
        isOpen={instTarget !== null}
        onClose={() => setInstTarget(null)}
        title={instTarget ? `${instTarget.firstName} ${instTarget.lastName}` : ""}
        subtitle={t("shared.actions.institution")}
        icon={<Users size={18} />}
        closeLabel={tc("common.cancel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button fullWidth icon={<Check size={14} />} onClick={() => instTarget && instMutation.mutate(instTarget.id)} loading={instMutation.isPending}>
              {tc("common.save")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setInstTarget(null)}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label={t("shared.fields.university")}>
            <Select className={iS} value={instForm.universityId}
              onChange={(e) => setInstForm({ universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
              <option value="">{t("shared.options.noLink")}</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} - {u.name}</option>)}
            </Select>
          </Field>
          {instForm.universityId && (
            <Field label={t("shared.fields.faculty")}>
              <Select className={iS} value={instForm.facultyId}
                onChange={(e) => setInstForm({ ...instForm, facultyId: e.target.value ? Number(e.target.value) : "" })}>
                <option value="">{t("shared.options.noFaculty")}</option>
                {instFaculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} - {f.name}</option>)}
              </Select>
            </Field>
          )}
        </div>
      </SidePanel>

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
    </>
  );
}


