import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Book, Button, Check, ConfirmDialog, InfoBanner as DSInfoBanner, Select, SidePanel, UserCheck, UserMinus, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { Pagination } from "../../shared/components/shared/Pagination";
import { adminService, AdminSearchInput, FilterBar, InfoBanner, Field, adminInputClass as iS, useAllFaculties, useUniversities, useFacultiesByUniversity } from "../../features/admin";
import { StudentTableRow, type StudentRow } from "../../features/admin";
import { StudentSkeletonRows } from "../../features/admin";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";

interface PageResult { data: StudentRow[]; total: number; page: number; totalPages: number; }

export default function AdminStudentsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [filterSmer, setFilterSmer] = useState("");
  const [facultyTarget, setFacultyTarget] = useState<StudentRow | null>(null);
  const [univId, setUnivId] = useState<number | "">("");
  const [facId, setFacId] = useState<number | "">("");
  const [confirmToggle, setConfirmToggle] = useState<StudentRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "students", page, search, filterUnivId, filterFacId, filterSmer],
    queryFn: () => adminService.getStudents(page, 25, search, filterUnivId, filterFacId, filterSmer).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useUniversities();

  const { data: filterFaculties = [] } = useFacultiesByUniversity(filterUnivId || null);

  const { data: formFaculties = [] } = useFacultiesByUniversity(univId || null);

  const { data: allFaculties = [] } = useAllFaculties();

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateStudent(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setConfirmToggle(null); },
  });

  const facultyMutation = useMutation({
    mutationFn: () => adminService.updateStudentFaculty(facultyTarget!.id, univId ? Number(univId) : null, facId ? Number(facId) : null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setFacultyTarget(null); },
  });

  const openFaculty = useCallback((s: StudentRow) => { setUnivId(s.universityId ?? ""); setFacId(s.facultyId ?? ""); setFacultyTarget(s); }, []);

  const students = data?.data ?? [];

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<UserCheck size={18} />}
          title={t("students.title")}
          subtitle={t("students.subtitle", { count: data?.total ?? "-" })}
          aside={<InfoBanner text={t("students.info")} />}
        />

        <FilterBar
          universities={universities} faculties={filterFaculties}
          universityId={filterUnivId} facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
          smer={filterSmer}
          onSmer={(v) => { setFilterSmer(v); setPage(1); }}
        />

        <AdminSearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder={t("students.searchPlaceholder")}
          width={380}
        />

        <section>
          <SectionHeader title={t("students.section")} />
          <div className="rounded-lg overflow-hidden border border-border">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {[t("students.columns.name"), t("students.columns.email"), t("students.columns.index"), t("students.columns.status"), t("students.columns.institution"), t("students.columns.actions")].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-2xs text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <StudentSkeletonRows /> : students.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-6">
                    <TableEmptyState size="compact" glyph="people" message={t("students.empty")} />
                  </td></tr>
                ) : students.map((s) => (
                  <StudentTableRow
                    key={s.id} s={s}
                    universities={universities} allFaculties={allFaculties}
                    onFaculty={openFaculty}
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
        isOpen={facultyTarget !== null}
        onClose={() => setFacultyTarget(null)}
        title={facultyTarget ? `${facultyTarget.firstName} ${facultyTarget.lastName}` : ""}
        subtitle={t("shared.actions.faculty")}
        icon={<Book size={18} />}
        closeLabel={tc("common.cancel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button variant="warning" fullWidth icon={<Check size={14} />} onClick={() => facultyMutation.mutate()} loading={facultyMutation.isPending}>
              {t("shared.actions.change")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setFacultyTarget(null)}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <DSInfoBanner variant="warn" text={t("shared.errors.enrollmentWarn")} />
          <Field label={t("shared.fields.university")}>
            <Select className={iS} value={univId} onChange={(e) => { setUnivId(e.target.value ? Number(e.target.value) : ""); setFacId(""); }}>
              <option value="">{t("shared.options.noLink")}</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} - {u.name}</option>)}
            </Select>
          </Field>
          {univId && (
            <Field label={t("shared.fields.faculty")}>
              <Select className={iS} value={facId} onChange={(e) => setFacId(e.target.value ? Number(e.target.value) : "")}>
                <option value="">{t("shared.options.noFaculty")}</option>
                {formFaculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} - {f.name}</option>)}
              </Select>
            </Field>
          )}
        </div>
      </SidePanel>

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
    </>
  );
}


