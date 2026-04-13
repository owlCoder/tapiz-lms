import { useEffect, useState } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { StatusBadge } from "../../components/shared/StatusBadge";
import { sessionService } from "../../services/sessionService";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { Session } from "../../models/sessions/Session";
import { Calendar } from "../../components/icons";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";

export default function SessionsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessions, setSessions]   = useState<Session[]>([]);
  const [loading, setLoading]     = useState(false);

  useEffect(() => {
    if (!subjectId) return;
    const load = async () => {
      setLoading(true);
      try {
        const r = await sessionService.getAll(subjectId);
        setSessions(r.data);
      } catch {
        setSessions([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [subjectId]);

  return (
    <Layout>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title="Termini"
          subtitle={loading ? "" : `${sessions.length} termina`}
          action={<SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />}
        />

        {loading ? (
          <SkeletonTable rows={5} cols={4} />
        ) : !subjectId ? (
          <EmptyState message="Odaberite predmet" />
        ) : sessions.length === 0 ? (
          <EmptyState message="Nema kreiranih termina za ovaj predmet." />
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
                    const active = s.isActive && !expired;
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
                          <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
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
