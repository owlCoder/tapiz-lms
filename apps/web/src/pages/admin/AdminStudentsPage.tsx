import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import Pagination from "../../shared/components/ui/Pagination";
import { adminService } from "../../features/admin/services/adminService";

interface StudentRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  isActive: boolean;
  universityId: number | null;
  facultyId: number | null;
}
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: StudentRow[]; total: number; page: number; totalPages: number; }
type FacultyModal = { studentId: number; universityId: number | ""; facultyId: number | "" };

export default function AdminStudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [facultyModal, setFacultyModal] = useState<FacultyModal | null>(null);

  const { data, isLoading } = useQuery<PageResult>({
    queryKey: ["admin", "students", page, search],
    queryFn: () => adminService.getStudents(page, 25, search).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", facultyModal?.universityId],
    queryFn: () => adminService.getFaculties(facultyModal!.universityId as number).then((r) => r.data),
    enabled: !!facultyModal?.universityId,
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      adminService.activateStudent(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "students"] }),
  });

  const facultyMutation = useMutation({
    mutationFn: (m: FacultyModal) =>
      adminService.updateStudentFaculty(m.studentId, m.universityId ? Number(m.universityId) : null, m.facultyId ? Number(m.facultyId) : null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setFacultyModal(null); },
  });

  return (
    <Layout>
      <div className="p-6 space-y-4">
        <h1 className="text-xl font-bold text-txt-1">Studenti</h1>

        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Pretraga po imenu, email-u ili broju indeksa..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-80 rounded border border-border bg-ink-300 px-3 py-1.5 text-sm text-txt-1 placeholder:text-txt-4"
          />
          {isLoading && <span className="text-xs text-txt-4">Učitavanje...</span>}
        </div>

        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-ink-300 text-xs font-semibold uppercase text-txt-4">
              <tr>
                <th className="px-4 py-2 text-left">Ime i prezime</th>
                <th className="px-4 py-2 text-left">Email</th>
                <th className="px-4 py-2 text-left">Indeks</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Institucija</th>
                <th className="px-4 py-2 text-left">Akcije</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-ink-300">
                  <td className="px-4 py-2 font-medium text-txt-1">{s.firstName} {s.lastName}</td>
                  <td className="px-4 py-2 text-txt-3">{s.email}</td>
                  <td className="px-4 py-2 text-txt-3">{s.smer} {s.indexNumber}/{s.enrollmentYear}</td>
                  <td className="px-4 py-2">
                    {s.isActive
                      ? <span className="text-xs text-green-400">Aktivan</span>
                      : <span className="text-xs text-warn">Neaktivan</span>}
                  </td>
                  <td className="px-4 py-2 text-txt-4 text-xs">
                    {s.facultyId ? `F:${s.facultyId}` : "—"}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setFacultyModal({ studentId: s.id, universityId: s.universityId ?? "", facultyId: s.facultyId ?? "" })}
                        className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                      >
                        Fakultet
                      </button>
                      <button
                        onClick={() => activateMutation.mutate({ id: s.id, isActive: !s.isActive })}
                        className="rounded bg-ink-300 px-2 py-1 text-xs text-txt-2 hover:text-txt-1"
                      >
                        {s.isActive ? "Deaktiviraj" : "Aktiviraj"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && (data?.data ?? []).length === 0 && (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-sm text-txt-4">Nema studenata</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-txt-4">Ukupno: {data?.total ?? 0}</span>
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onPage={setPage} />
        </div>
      </div>

      {facultyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-80 rounded border border-border bg-ink-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-txt-1">Promeni fakultet</h3>
            <p className="text-xs text-warn">Ova akcija briše prethodne enrollment podatke studenta.</p>
            <div>
              <label className="block text-xs text-txt-4 mb-1">Univerzitet</label>
              <select
                className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                value={facultyModal.universityId}
                onChange={(e) => setFacultyModal({ ...facultyModal, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}
              >
                <option value="">— Bez veze —</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
              </select>
            </div>
            {facultyModal.universityId && (
              <div>
                <label className="block text-xs text-txt-4 mb-1">Fakultet</label>
                <select
                  className="w-full rounded border border-border bg-ink-300 px-2 py-1.5 text-sm text-txt-1"
                  value={facultyModal.facultyId}
                  onChange={(e) => setFacultyModal({ ...facultyModal, facultyId: e.target.value ? Number(e.target.value) : "" })}
                >
                  <option value="">— Bez fakulteta —</option>
                  {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                </select>
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setFacultyModal(null)} className="rounded border border-border px-3 py-1.5 text-xs text-txt-3">Odustani</button>
              <button
                onClick={() => facultyMutation.mutate(facultyModal)}
                disabled={facultyMutation.isPending}
                className="rounded bg-warn px-3 py-1.5 text-xs font-semibold text-ink-100 disabled:opacity-50"
              >
                Promeni
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
