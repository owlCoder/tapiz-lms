import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ConfirmDialog, University, UserCheck, UserMinus } from "@tapizlabs/ui";
import { Pagination } from "../../shared/components/shared/Pagination";
import { FilterBar, StudentFacultyDialog, adminService, institutionLabel, useAllFaculties, useUniversities, useFacultiesByUniversity, type StudentRow } from "../../features/admin";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { Directory } from "../../shared/components/ui/directory/Directory";

interface PageResult { data: StudentRow[]; total: number; page: number; totalPages: number; }

export default function AdminStudentsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [filterSmer, setFilterSmer] = useState("");
  const [facultyTarget, setFacultyTarget] = useState<StudentRow | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<StudentRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "students", page, search, filterUnivId, filterFacId, filterSmer],
    queryFn: () => adminService.getStudents(page, 25, search, filterUnivId, filterFacId, filterSmer).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useUniversities();

  const { data: filterFaculties = [] } = useFacultiesByUniversity(filterUnivId || null);

  const { data: allFaculties = [] } = useAllFaculties();

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateStudent(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setConfirmToggle(null); },
  });

  const students = data?.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <ScreenTitle title={t("students.title")} subtitle={t("students.subtitle", { count: data?.total ?? "-" })} />

      <Directory
        columns={[t("directory.index"), t("directory.institution")]}
        loading={isLoading}
        empty={{ title: t("students.empty") }}
        toolbar={
          <>
            <ListSearchInput className="min-w-0 flex-1 basis-60" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={t("students.searchPlaceholder")} />
            <div className="w-full xl:w-auto xl:min-w-xl">
              <FilterBar
                universities={universities} faculties={filterFaculties}
                universityId={filterUnivId} facultyId={filterFacId}
                onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
                onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
                smer={filterSmer}
                onSmer={(v) => { setFilterSmer(v); setPage(1); }}
              />
            </div>
          </>
        }
        footer={<Pagination page={page} totalPages={data?.totalPages ?? 1} totalItems={data?.total} pageSize={25} onChange={setPage} />}
        people={students.map((s) => {
          const index = `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`;
          const institution = institutionLabel(s, allFaculties, universities) ?? "";
          return {
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            active: s.isActive,
            cells: [index, institution],
            facts: [
              { label: t("directory.index"), value: index },
              { label: t("directory.institution"), value: institution },
            ],
            actions: [
              { key: "faculty", primary: true, label: t("shared.actions.faculty"), icon: <University size={14} />, onSelect: () => setFacultyTarget(s) },
              {
                key: "toggle",
                label: s.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate"),
                icon: s.isActive ? <UserMinus size={14} /> : <UserCheck size={14} />,
                danger: s.isActive,
                onSelect: () => setConfirmToggle(s),
              },
            ],
          };
        })}
      />

      {facultyTarget ? <StudentFacultyDialog student={facultyTarget} onClose={() => setFacultyTarget(null)} /> : null}

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive ? t("students.confirm.deactivateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName }) : t("students.confirm.activateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })}
          description={confirmToggle.isActive ? t("students.confirm.deactivateDesc") : t("students.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive ? t("students.confirm.deactivateLabel") : t("students.confirm.activateLabel")}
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


