import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import Pagination from "../../shared/components/ui/Pagination";
import { ActivityMenu, X, Check, Book, UserCheck, UserMinus } from "../../shared/components/icons";
import { adminService } from "../../features/admin/services/adminService";

interface StudentRow { id: number; firstName: string; lastName: string; email: string; smer: string; indexNumber: number; enrollmentYear: number; isActive: boolean; universityId: number | null; facultyId: number | null; }
interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }
interface PageResult { data: StudentRow[]; total: number; page: number; totalPages: number; }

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

const iS = "w-full px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300";
const labelCls = "block font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 mb-1.5";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className={labelCls}>{label}</label>{children}</div>;
}

export default function AdminStudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [facultyTarget, setFacultyTarget] = useState<StudentRow | null>(null);
  const [univId, setUnivId] = useState<number | "">("");
  const [facId, setFacId] = useState<number | "">("");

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
    queryKey: ["admin", "faculties", univId],
    queryFn: () => adminService.getFaculties(univId as number).then((r) => r.data),
    enabled: !!univId,
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateStudent(id, isActive),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "students"] }),
  });

  const facultyMutation = useMutation({
    mutationFn: () => adminService.updateStudentFaculty(facultyTarget!.id, univId ? Number(univId) : null, facId ? Number(facId) : null),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "students"] }); setFacultyTarget(null); },
  });

  const openFaculty = (s: StudentRow) => {
    setUnivId(s.universityId ?? "");
    setFacId(s.facultyId ?? "");
    setFacultyTarget(s);
  };

  const students = data?.data ?? [];

  return (
    <Layout wide>
      <div className="space-y-6">
        <PageHeader
          icon={<ActivityMenu size={18} />}
          title="Studenti"
          subtitle={`Ukupno: ${data?.total ?? "—"} · Aktivacija i fakultet`}
          action={facultyTarget && <Button variant="secondary" icon={<X size={14} />} onClick={() => setFacultyTarget(null)}>Zatvori</Button>}
        />

        {/* Inline faculty form */}
        {facultyTarget && (
          <div className="border-2 border-warn/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="⚠" title={`PROMENA FAKULTETA — ${facultyTarget.firstName} ${facultyTarget.lastName}`} />
            <div className="flex items-start gap-2 px-3 py-2.5 bg-warn/10 border border-warn text-xs text-warn font-mono">
              Ova akcija briše prethodne enrollment podatke studenta.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Univerzitet">
                <select className={iS} value={univId}
                  onChange={(e) => { setUnivId(e.target.value ? Number(e.target.value) : ""); setFacId(""); }}>
                  <option value="">— Bez veze —</option>
                  {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
                </select>
              </Field>
              {univId && (
                <Field label="Fakultet">
                  <select className={iS} value={facId} onChange={(e) => setFacId(e.target.value ? Number(e.target.value) : "")}>
                    <option value="">— Bez fakulteta —</option>
                    {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
                  </select>
                </Field>
              )}
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" icon={<X size={14} />} onClick={() => setFacultyTarget(null)}>Odustani</Button>
              <Button variant="warning" icon={<Check size={14} />} onClick={() => facultyMutation.mutate()} loading={facultyMutation.isPending}>Promeni</Button>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Pretraga po imenu, email-u ili broju indeksa..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
            style={{ width: 340 }}
          />
        </div>

        {/* Table */}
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
                {isLoading ? (
                  <SkeletonRows />
                ) : students.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">Nema studenata</td></tr>
                ) : students.map((s) => (
                  <tr key={s.id} className="border-t border-border hover:bg-ink-300/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-txt-1 text-[13px]">{s.firstName} {s.lastName}</td>
                    <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.email}</td>
                    <td className="px-4 py-3 text-txt-3 font-mono text-[11px]">{s.smer} {s.indexNumber}/{s.enrollmentYear}</td>
                    <td className="px-4 py-3">
                      {s.isActive
                        ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivan</span>
                        : <span className="font-mono text-[9px] tracking-widest uppercase text-warn">Neaktivan</span>}
                    </td>
                    <td className="px-4 py-3 text-txt-4 text-xs">{s.facultyId ? `F:${s.facultyId}` : "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        <Button variant="outline-secondary" size="xs" icon={<Book size={12} />} onClick={() => openFaculty(s)}>Fakultet</Button>
                        <Button
                          variant={s.isActive ? "outline-danger" : "outline-success"} size="xs"
                          icon={s.isActive ? <UserMinus size={12} /> : <UserCheck size={12} />}
                          onClick={() => activateMutation.mutate({ id: s.id, isActive: !s.isActive })}>
                          {s.isActive ? "Deaktiviraj" : "Aktiviraj"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="font-mono text-[10px] text-txt-4">Stranica {page} od {data?.totalPages ?? 1}</span>
            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPage={setPage} />
          </div>
        </section>
      </div>
    </Layout>
  );
}
