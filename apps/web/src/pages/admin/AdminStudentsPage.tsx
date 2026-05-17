import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import Pagination from "../../shared/components/ui/Pagination";
import { adminService } from "../../features/admin/services/adminService";

interface StudentRow { id: number; firstName: string; lastName: string; email: string; smer: string; indexNumber: number; enrollmentYear: number; isActive: boolean; universityId: number | null; facultyId: number | null; }
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: StudentRow[]; total: number; page: number; totalPages: number; }
type FacultyModal = { studentId: number; universityId: number | ""; facultyId: number | "" };

const iS = { background: "var(--color-ink-300)", border: "1px solid var(--color-border)", color: "var(--color-txt-1)", outline: "none" } as const;
const iC = "w-full px-3 py-2 text-sm";

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", width: 380, maxWidth: "92vw" }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, color: "var(--color-txt-1)" }}>{title}</span>
          <button onClick={onClose} style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 6 }}>{label}</label>{children}</div>;
}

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
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateStudent(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "students"] }),
  });

  const facultyMutation = useMutation({
    mutationFn: (m: FacultyModal) => adminService.updateStudentFaculty(m.studentId, m.universityId ? Number(m.universityId) : null, m.facultyId ? Number(m.facultyId) : null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setFacultyModal(null); },
  });

  const students = data?.data ?? [];

  return (
    <Layout>
      <div className="p-6 space-y-5">
        <div>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--color-txt-1)" }}>Studenti</h1>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2, letterSpacing: "0.06em" }}>Ukupno: {data?.total ?? "—"}</p>
        </div>

        <div className="flex items-center gap-3">
          <input type="text" placeholder="Pretraga po imenu, email-u ili broju indeksa..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm" style={{ ...iS, width: 320 }} />
          {isLoading && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>Učitavanje...</span>}
        </div>

        <div style={{ border: "1px solid var(--color-border)" }}>
          <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}>
                {["IME I PREZIME", "EMAIL", "INDEKS", "STATUS", "INSTITUCIJA", "AKCIJE"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left" style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.12em", color: "var(--color-txt-4)", fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.length === 0 && !isLoading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: "var(--color-txt-4)", fontSize: 13 }}>Nema studenata</td></tr>
              ) : students.map((s) => (
                <tr key={s.id} style={{ borderTop: "1px solid var(--color-border)" }} className="hover:bg-ink-300/50 transition-colors">
                  <td className="px-4 py-3" style={{ fontWeight: 600, color: "var(--color-txt-1)", fontSize: 13 }}>{s.firstName} {s.lastName}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{s.email}</td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-3)", fontFamily: "var(--font-mono)", fontSize: 11 }}>{s.smer} {s.indexNumber}/{s.enrollmentYear}</td>
                  <td className="px-4 py-3">
                    {s.isActive
                      ? <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-signal-400)" }}>Aktivan</span>
                      : <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-warn)" }}>Neaktivan</span>}
                  </td>
                  <td className="px-4 py-3" style={{ color: "var(--color-txt-4)", fontSize: 12 }}>
                    {s.facultyId ? `F:${s.facultyId}` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => setFacultyModal({ studentId: s.id, universityId: s.universityId ?? "", facultyId: s.facultyId ?? "" })}
                        style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border)", color: "var(--color-txt-2)", padding: "4px 10px", fontSize: 11, cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget.style.color = "var(--color-txt-1)")}
                        onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-2)")}>
                        Fakultet
                      </button>
                      <button onClick={() => activateMutation.mutate({ id: s.id, isActive: !s.isActive })}
                        style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border)", color: s.isActive ? "var(--color-warn)" : "var(--color-txt-2)", padding: "4px 10px", fontSize: 11, cursor: "pointer" }}
                        onMouseEnter={e => (e.currentTarget.style.color = s.isActive ? "var(--color-bad)" : "var(--color-txt-1)")}
                        onMouseLeave={e => (e.currentTarget.style.color = s.isActive ? "var(--color-warn)" : "var(--color-txt-2)")}>
                        {s.isActive ? "Deaktiviraj" : "Aktiviraj"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between">
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>Stranica {page} od {data?.totalPages ?? 1}</span>
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onPage={setPage} />
        </div>
      </div>

      {facultyModal && (
        <Modal title="Promeni fakultet studenta" onClose={() => setFacultyModal(null)}>
          <div style={{ background: "var(--color-warn-bg, #2a1a00)", border: "1px solid var(--color-warn)", padding: "8px 12px" }}>
            <p style={{ color: "var(--color-warn)", fontSize: 11, fontFamily: "var(--font-mono)" }}>Ova akcija briše prethodne enrollment podatke studenta.</p>
          </div>
          <Field label="Univerzitet">
            <select className={iC} style={iS} value={facultyModal.universityId}
              onChange={(e) => setFacultyModal({ ...facultyModal, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
              <option value="">— Bez veze —</option>
              {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </Field>
          {facultyModal.universityId && (
            <Field label="Fakultet">
              <select className={iC} style={iS} value={facultyModal.facultyId}
                onChange={(e) => setFacultyModal({ ...facultyModal, facultyId: e.target.value ? Number(e.target.value) : "" })}>
                <option value="">— Bez fakulteta —</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
              </select>
            </Field>
          )}
          <div className="flex gap-2 justify-end pt-1">
            <button onClick={() => setFacultyModal(null)} style={{ border: "1px solid var(--color-border)", background: "none", color: "var(--color-txt-3)", padding: "6px 14px", fontSize: 12, cursor: "pointer" }}>Odustani</button>
            <button onClick={() => facultyMutation.mutate(facultyModal)} disabled={facultyMutation.isPending}
              style={{ background: "var(--color-warn)", color: "var(--color-ink-100)", border: "none", padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: facultyMutation.isPending ? "not-allowed" : "pointer", opacity: facultyMutation.isPending ? 0.6 : 1 }}>
              {facultyMutation.isPending ? "Čuvanje..." : "Promeni"}
            </button>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
