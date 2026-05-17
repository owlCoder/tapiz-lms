import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { Pagination } from "../../shared/components/shared/Pagination";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { ActivityMenu, X, Check, Book, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";
import { StatusBadge, Field, iS, InfoBanner, FilterBar, SearchBar } from "../../features/admin/components/shared";

interface StudentRow {
  id: number; firstName: string; lastName: string; email: string;
  smer: string; indexNumber: number; enrollmentYear: number;
  isActive: boolean; universityId: number | null; facultyId: number | null;
}
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface Department { id: number; name: string; shortName: string | null; }
interface PageResult { data: StudentRow[]; total: number; page: number; totalPages: number; }

// ── Sub-components ───────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <tr key={i} className="border-t border-border">
          {[48, 40, 28, 16, 24, 28].map((w, j) => (
            <td key={j} className="px-4 py-3"><Skeleton className={`h-4 w-${w}`} /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

interface FacultyFormCellProps {
  universities: University[];
  faculties: Faculty[];
  univId: number | "";
  facId: number | "";
  onUnivChange: (id: number | "") => void;
  onFacChange: (id: number | "") => void;
  onSave: () => void;
  onCancel: () => void;
  isPending: boolean;
}
function FacultyFormCell({ universities, faculties, univId, facId, onUnivChange, onFacChange, onSave, onCancel, isPending }: FacultyFormCellProps) {
  return (
    <td colSpan={6} className="px-5 py-4 bg-ink-200 border-t border-warn/40">
      <div className="flex items-start gap-2 px-3 py-2.5 mb-4 bg-warn/10 border border-warn text-xs text-warn font-mono">
        Ova akcija briše prethodne enrollment podatke studenta.
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Univerzitet">
          <select className={iS} value={univId} onChange={(e) => onUnivChange(e.target.value ? Number(e.target.value) : "")}>
            <option value="">— Bez veze —</option>
            {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
          </select>
        </Field>
        {univId && (
          <Field label="Fakultet">
            <select className={iS} value={facId} onChange={(e) => onFacChange(e.target.value ? Number(e.target.value) : "")}>
              <option value="">— Bez fakulteta —</option>
              {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <Button variant="secondary" icon={<X size={14} />} onClick={onCancel}>Odustani</Button>
        <Button variant="warning" icon={<Check size={14} />} onClick={onSave} loading={isPending}>Promeni</Button>
      </div>
    </td>
  );
}

interface StudentTableRowProps {
  s: StudentRow;
  isFacultyOpen: boolean;
  universities: University[];
  formFaculties: Faculty[];
  univId: number | "";
  facId: number | "";
  onUnivChange: (id: number | "") => void;
  onFacChange: (id: number | "") => void;
  onFaculty: (s: StudentRow) => void;
  onToggleActive: (s: StudentRow) => void;
  onSaveFaculty: () => void;
  onCancelFaculty: () => void;
  facultyPending: boolean;
}
function StudentTableRow({ s, isFacultyOpen, universities, formFaculties, univId, facId, onUnivChange, onFacChange, onFaculty, onToggleActive, onSaveFaculty, onCancelFaculty, facultyPending }: StudentTableRowProps) {
  return (
    <>
      <tr className={`border-t border-border transition-colors ${isFacultyOpen ? "bg-ink-200" : "hover:bg-ink-300/50"}`}>
        <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.email}</td>
        <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.smer} {s.indexNumber}/{s.enrollmentYear}</td>
        <td className="px-4 py-3"><StatusBadge active={s.isActive} /></td>
        <td className="px-4 py-3 text-txt-4 text-xs">{s.facultyId ? `F:${s.facultyId}` : "—"}</td>
        <td className="px-4 py-3">
          <div className="flex gap-1.5">
            <Button variant={isFacultyOpen ? "primary" : "outline-secondary"} size="xs" icon={<Book size={12} />} onClick={() => isFacultyOpen ? onCancelFaculty() : onFaculty(s)}>Fakultet</Button>
            <Button
              variant={s.isActive ? "outline-danger" : "outline-success"} size="xs"
              icon={s.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
              onClick={() => onToggleActive(s)}>
              {s.isActive ? "Deaktiviraj" : "Aktiviraj"}
            </Button>
          </div>
        </td>
      </tr>
      {isFacultyOpen && (
        <tr className="border-t border-warn/30">
          <FacultyFormCell
            universities={universities} faculties={formFaculties}
            univId={univId} facId={facId}
            onUnivChange={onUnivChange} onFacChange={onFacChange}
            onSave={onSaveFaculty} onCancel={onCancelFaculty}
            isPending={facultyPending}
          />
        </tr>
      )}
    </>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminStudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [filterDeptId, setFilterDeptId] = useState<number | null>(null);
  const [facultyTarget, setFacultyTarget] = useState<StudentRow | null>(null);
  const [univId, setUnivId] = useState<number | "">("");
  const [facId, setFacId] = useState<number | "">("");
  const [confirmToggle, setConfirmToggle] = useState<StudentRow | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "students", page, search, filterUnivId, filterFacId, filterDeptId],
    queryFn: () => adminService.getStudents(page, 25, search, filterUnivId, filterFacId, filterDeptId).then((r) => r.data),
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

  const { data: filterDepartments = [] } = useQuery<Department[]>({
    queryKey: ["admin", "departments", filterFacId],
    queryFn: () => adminService.getDepartmentsByFaculty(filterFacId as number).then((r) => r.data),
    enabled: !!filterFacId,
  });

  const { data: formFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", univId],
    queryFn: () => adminService.getFaculties(univId as number).then((r) => r.data),
    enabled: !!univId,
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
  const closeFaculty = () => setFacultyTarget(null);

  const students = data?.data ?? [];

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<ActivityMenu size={18} />}
          title="Studenti"
          subtitle={`Ukupno: ${data?.total ?? "—"} · Aktivacija i fakultet`}
        />

        <InfoBanner text="Pregled svih registrovanih studenata sa mogućnošcu pretrage, izmene podataka i resetovanja lozinke." />

        <FilterBar
          universities={universities}
          faculties={filterFaculties}
          departments={filterDepartments}
          universityId={filterUnivId}
          facultyId={filterFacId}
          departmentId={filterDeptId}
          onUniversity={(id) => { setFilterUnivId(id); setPage(1); }}
          onFaculty={(id) => { setFilterFacId(id); setPage(1); }}
          onDepartment={(id) => { setFilterDeptId(id); setPage(1); }}
        />

        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder="Pretraga po imenu, email-u ili broju indeksa..."
          width={380}
        />

        <section>
          <SectionHeader num="01" title="LISTA STUDENATA" />
          <div className="border border-border">
            <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-border bg-ink-300">
                  {["IME I PREZIME", "EMAIL", "INDEKS", "STATUS", "INSTITUCIJA", "AKCIJE"].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <SkeletonRows /> : students.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema studenata</td></tr>
                ) : students.map((s) => (
                  <StudentTableRow
                    key={s.id}
                    s={s}
                    isFacultyOpen={facultyTarget?.id === s.id}
                    universities={universities}
                    formFaculties={formFaculties}
                    univId={univId}
                    facId={facId}
                    onUnivChange={(id) => { setUnivId(id); setFacId(""); }}
                    onFacChange={setFacId}
                    onFaculty={openFaculty}
                    onToggleActive={setConfirmToggle}
                    onSaveFaculty={() => facultyMutation.mutate()}
                    onCancelFaculty={closeFaculty}
                    facultyPending={facultyMutation.isPending}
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
          description={confirmToggle.isActive ? "Student neće moći da se prijavi na sistem." : "Student će ponovo moći da se prijavi na sistem."}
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
