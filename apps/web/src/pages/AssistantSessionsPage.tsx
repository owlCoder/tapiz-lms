import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { SubjectSelector } from "../components/ui/SubjectSelector";
import { sessionService } from "../services/sessionService";
import type { Session } from "../types";

export default function AssistantSessionsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    sessionService.getAll(subjectId)
      .then((r) => setSessions(r.data))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  return (
    <Layout>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Termini</h2>
            <p className="text-sm text-gray-400">{sessions.length} termina</p>
          </div>
          <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-12">
            <svg className="animate-spin mx-auto mb-2" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
            Učitavanje...
          </div>
        ) : !subjectId ? (
          <div className="text-center text-gray-400 py-12">Odaberite predmet</div>
        ) : sessions.length === 0 ? (
          <div className="text-center text-gray-400 py-12">Nema kreiranih termina za ovaj predmet.</div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ističe</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Kreiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {sessions.map((s) => {
                    const expired = new Date() > new Date(s.qrExpiresAt);
                    return (
                      <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center">
                              <span className="text-xs font-bold text-primary-700">#{s.sessionNumber}</span>
                            </div>
                            <span className="font-medium text-gray-900">Termin {s.sessionNumber}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${s.isActive && !expired ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${s.isActive && !expired ? "bg-emerald-500" : "bg-gray-400"}`}></span>
                            {s.isActive && !expired ? "Aktivan" : "Neaktivan"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {new Date(s.qrExpiresAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                          {" · "}
                          {new Date(s.qrExpiresAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit" })}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400 hidden md:table-cell">
                          {new Date(s.createdAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
