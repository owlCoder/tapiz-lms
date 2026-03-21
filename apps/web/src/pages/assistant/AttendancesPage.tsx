import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { attendanceService } from "../../services/attendanceService";
import type { Attendance } from "../../types";

export default function AttendancesPage() {
  const [subjectId, setSubjectId]   = useState<number | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading]       = useState(false);
  const [search, setSearch]         = useState("");

  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    attendanceService.getAll(subjectId).then((r) => setAttendances(r.data)).catch(() => setAttendances([])).finally(() => setLoading(false));
  }, [subjectId]);

  const filtered = attendances.filter((a) => {
    const q = search.toLowerCase();
    return a.student.lastName.toLowerCase().includes(q) || a.student.firstName.toLowerCase().includes(q) ||
      String(a.student.indexNumber).includes(q) || String(a.session.sessionNumber).includes(q);
  });

  return (
    <Layout>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          title="Prisustva"
          subtitle={`${attendances.length} evidentiranih prisustva`}
          action={<SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />}
        />

        {subjectId && <SearchInput value={search} onChange={setSearch} placeholder="Pretraži..." className="w-full sm:w-64" />}

        {loading ? <EmptyState loading /> : !subjectId ? (
          <EmptyState message="Odaberite predmet" />
        ) : filtered.length === 0 ? (
          <EmptyState message="Nema evidentiranih prisustva." />
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Student</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Evidentirano</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-900">{a.student.lastName} {a.student.firstName}</span>
                        <p className="text-xs text-gray-400 mt-0.5 font-mono">{a.student.indexNumber}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">#{a.session.sessionNumber}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                        {new Date(a.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        {" "}{new Date(a.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
