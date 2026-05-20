import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Pagination } from "../../shared/components/shared/Pagination";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { FilterBar } from "../../features/admin/components/FilterBar";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SearchInput } from "../../shared/components/shared/SearchInput";
import { StudentTableRow, type StudentRow } from "../../features/admin/components/students/StudentTableRow";
import { StudentSkeletonRows } from "../../features/admin/components/students/StudentSkeletonRows";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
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
  const [univId, setUnivId] = useState<number | "">("");
  const [facId, setFacId] = useState<number | "">("");
  const [confirmToggle, setConfirmToggle] = useState<StudentRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "students", page, search, filterUnivId, filterFacId, filterSmer],
    queryFn: () => adminService.getStudents(page, 25, search, filterUnivId, filterFacId, filterSmer).then((r) => r.data),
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

  const { data: formFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", univId],
    queryFn: () => adminService.getFaculties(univId as number).then((r) => r.data),
    enabled: !!univId,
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
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateStudent(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setConfirmToggle(null); },
  });

  const facultyMutation = useMutation({
    mutationFn: () => adminService.updateStudentFaculty(facultyTarget!.id, univId ? Number(univId) : null, facId ? Number(facId) : null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setFacultyTarget(null); },
  });

  const openFaculty = (s: StudentRow) => { setUnivId(s.universityId ?? ""); setFacId(s.facultyId ?? ""); setFacultyTarget(s); };

  const students = data?.data ?? [];

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<UserCheck size={18} />}
          title={t("students.title")}
          subtitle={t("students.subtitle", { count: data?.total ?? "—" })}
        />

        <InfoBanner text={t("students.info")} />

        <FilterBar
          universities={universities} faculties={filterFaculties}
          universityId={filterUnivId} facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
          smer={filterSmer}
          onSmer={(v) => { setFilterSmer(v); setPage(1); }}
        />

        <SearchInput
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Pretraga po imenu, email-u ili broju indeksa..."
          style={{ width: 380 }}
          inputClassName="w-full pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
          iconClassName="text-txt-4"
          clearable={false}
        />

        <section>
          <SectionHeader num="01" title={t("students.section")} />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {["IME I PREZIME", "EMAIL", "INDEKS", "STATUS", "INSTITUCIJA", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <StudentSkeletonRows /> : students.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("students.empty")}</td></tr>
                ) : students.map((s) => (
                  <StudentTableRow
                    key={s.id} s={s}
                    isFacultyOpen={facultyTarget?.id === s.id}
                    universities={universities} formFaculties={formFaculties} allFaculties={allFaculties}
                    univId={univId} facId={facId}
                    onUnivChange={(id) => { setUnivId(id); setFacId(""); }}
                    onFacChange={setFacId}
                    onFaculty={openFaculty}
                    onToggleActive={setConfirmToggle}
                    onSaveFaculty={() => facultyMutation.mutate()}
                    onCancelFaculty={() => setFacultyTarget(null)}
                    facultyPending={facultyMutation.isPending}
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
    </Layout>
  );
}
