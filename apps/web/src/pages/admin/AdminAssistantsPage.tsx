import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../../shared/hooks/useToast";
import { ConfirmDialog, University, UserCheck, UserMinus } from "@tapizlabs/ui";
import { Pagination } from "../../shared/components/shared/Pagination";
import { AssistantInstitutionDialog, FilterBar, adminService, institutionLabel, useAllFaculties, useUniversities, useFacultiesByUniversity, type AssistantRow } from "../../features/admin";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { Directory } from "../../shared/components/ui/directory/Directory";

interface PageResult { data: AssistantRow[]; total: number; page: number; totalPages: number; }

export default function AdminAssistantsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [instTarget, setInstTarget] = useState<AssistantRow | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<AssistantRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", page, search, filterUnivId, filterFacId],
    queryFn: () => adminService.getAssistants(page, 25, search, filterUnivId, filterFacId).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useUniversities();

  const { data: filterFaculties = [] } = useFacultiesByUniversity(filterUnivId || null);

  const { data: allFaculties = [] } = useAllFaculties();

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateAssistant(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "assistants"] }); setConfirmToggle(null); },
    onError: () => showToast(t("assistants.toasts.toggleError"), false),
  });

  const assistants = data?.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <ScreenTitle title={t("assistants.title")} subtitle={t("assistants.subtitle", { count: data?.total ?? "-" })} />

      <Directory
        columns={[t("directory.institution"), t("directory.department")]}
        loading={isLoading}
        empty={{ title: t("assistants.empty") }}
        toolbar={
          <>
            <ListSearchInput className="min-w-0 flex-1 basis-60" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t("assistants.searchPlaceholder")} />
            <div className="w-full xl:w-auto xl:min-w-xl">
              <FilterBar
                universities={universities} faculties={filterFaculties}
                universityId={filterUnivId} facultyId={filterFacId}
                onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
                onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
              />
            </div>
          </>
        }
        footer={<Pagination page={page} totalPages={data?.totalPages ?? 1} totalItems={data?.total} pageSize={25} onChange={setPage} />}
        people={assistants.map((a) => {
          const institution = institutionLabel(a, allFaculties, universities) ?? "";
          return {
            id: a.id,
            firstName: a.firstName,
            lastName: a.lastName,
            email: a.email,
            active: a.isActive,
            cells: [institution, a.departmentName ?? ""],
            facts: [
              { label: t("directory.institution"), value: institution },
              { label: t("directory.department"), value: a.departmentName ?? "" },
              { label: t("directory.chair"), value: a.chairName ?? "" },
            ],
            actions: [
              { key: "institution", primary: true, label: t("shared.actions.institution"), icon: <University size={14} />, onSelect: () => setInstTarget(a) },
              {
                key: "toggle",
                label: a.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate"),
                icon: a.isActive ? <UserMinus size={14} /> : <UserCheck size={14} />,
                danger: a.isActive,
                onSelect: () => setConfirmToggle(a),
              },
            ],
          };
        })}
      />

      {instTarget ? <AssistantInstitutionDialog assistant={instTarget} onClose={() => setInstTarget(null)} /> : null}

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
    </div>
  );
}


