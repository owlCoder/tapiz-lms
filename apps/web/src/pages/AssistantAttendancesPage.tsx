import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { SubjectSelector } from "../components/ui/SubjectSelector";
import { attendanceService } from "../services/attendanceService";
import type { Attendance } from "../types";

export default function AssistantAttendancesPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    attendanceService.getAll(subjectId)
      .then((r) => setAttendances(r.data))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  const filtered = attendances.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.student.lastName.toLowerCase().includes(q) ||
      a.student.firstName.toLowerCase().includes(q) ||
      String(a.student.indexNumber).includes(q) ||
      String(a.session.sessionNumber).includes(q)
    );
  });

  return (
    <Layout>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Prisustva</h2>
            <p className="text-sm text-gray-400">{attendances.length} evidentiranih prisustva</p>
          </div>
          <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />
        </div>

        {subjectId && (
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </span>
            <input type="text" className="input-field pl-9 w-full sm:w-64"
              placeholder="Pretraži..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}

        {loading ? (
          <div className="text-center text-gray-400 py-12">
            <svg className="animate-spin mx-auto mb-2" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
            Učitavanje...
          </div>
        ) : !subjectId ? (
          <div className="text-center text-gray-400 py-12">Odaberite predmet</div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-12">Nema evidentiranih prisustva.</div>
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">
                          #{a.session.sessionNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                        {new Date(a.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        {" "}
                        {new Date(a.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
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
