// Assistant page listing sessions, with per-session attendance viewer (mobile: cards, desktop: table).
import { useEffect, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Bar } from "react-chartjs-2";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { StatusBadge } from "../../components/ui/feedback/StatusBadge";
import { sessionService } from "../../services/sessionService";
import { attendanceService } from "../../services/attendanceService";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { Session } from "../../models/sessions/Session";
import { Calendar, CheckCircle, X, Users } from "../../components/icons";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import type { Attendance } from "../../models/attendance/Attendance";

// ─── helpers ────────────────────────────────────────────────────────────────

function getPrimary(shade: number) {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-primary-${shade}`)
      .trim() || "#6d28d9"
  );
}

type AttendanceTab = "svi" | "prisutni" | "odsutni";

// ─── Attendance Modal ────────────────────────────────────────────────────────

interface AttendanceModalProps {
  session: Session;
  subjectId: number;
  onClose: () => void;
}

function AttendanceModal({ session, subjectId, onClose }: AttendanceModalProps) {
  const [tab, setTab] = useState<AttendanceTab>("svi");
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const r = await attendanceService.getAll(subjectId);
        if (!cancelled) {
          setAttendances((r.data as Attendance[]).filter((a) => a.session.id === session.id));
        }
      } catch {
        if (!cancelled) setAttendances([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [session.id, subjectId]);

  const presentCount = attendances.length;

  // For chart: hourly distribution of attendances
  const hourBuckets = useMemo(() => {
    const buckets: Record<number, number> = {};
    attendances.forEach((a) => {
      const h = new Date(a.recordedAt).getHours();
      buckets[h] = (buckets[h] ?? 0) + 1;
    });
    if (Object.keys(buckets).length === 0) return null;
    const hours = Object.keys(buckets).map(Number).sort((a, b) => a - b);
    return {
      labels: hours.map((h) => `${String(h).padStart(2, "0")}:00`),
      data: hours.map((h) => buckets[h]),
    };
  }, [attendances]);

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "svi", label: `Svi (${presentCount})` },
    { id: "prisutni", label: `Prisutni (${presentCount})` },
    { id: "odsutni", label: "Odsutni" },
  ];

  const displayed =
    tab === "odsutni"
      ? []   // we don't have enrolled list here — show note
      : attendances;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[90vh]"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
              <Users size={16} className="text-primary-700" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Termin #{session.sessionNumber}
              </p>
              <p className="text-xs text-gray-400">{session.sessionType}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-5 pt-3 pb-0 shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                tab === t.id
                  ? "bg-primary-50 text-primary-700"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <span className="w-6 h-6 rounded-full border-2 border-primary-600 border-t-transparent animate-spin" />
            </div>
          ) : tab === "odsutni" ? (
            <div className="py-8 text-center text-sm text-gray-400">
              <CheckCircle size={32} className="mx-auto mb-2 text-gray-300" />
              Lista odsutnih nije dostupna bez popisa upisanih studenata.
              <br />
              Koristite stranicu Prisustva za detaljan pregled.
            </div>
          ) : displayed.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">
              Nema evidentiranih prisustva za ovaj termin.
            </div>
          ) : (
            <>
              {/* Chart */}
              {hourBuckets && hourBuckets.labels.length > 1 && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Prisustva po satu
                  </p>
                  <Bar
                    data={{
                      labels: hourBuckets.labels,
                      datasets: [
                        {
                          label: "Prisustva",
                          data: hourBuckets.data,
                          backgroundColor: getPrimary(600),
                          borderRadius: 5,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          callbacks: { label: (ctx) => ` ${ctx.parsed.y} studenata` },
                        },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: {
                            stepSize: 1,
                            color: "rgba(148,163,184,0.9)",
                          },
                          grid: { color: "rgba(148,163,184,0.2)" },
                          border: { color: "rgba(148,163,184,0.4)" },
                        },
                        x: {
                          grid: { display: false },
                          border: { color: "rgba(148,163,184,0.4)" },
                          ticks: { color: "rgba(148,163,184,0.9)", font: { size: 10 } },
                        },
                      },
                    }}
                  />
                </div>
              )}

              {/* Student list */}
              <div className="border border-gray-100 rounded-xl divide-y divide-gray-100 overflow-hidden">
                {displayed.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 px-3 py-2.5">
                    <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {a.student.lastName} {a.student.firstName}
                      </p>
                      <p className="text-xs text-gray-400 font-mono">
                        {a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 shrink-0">
                      {new Date(a.recordedAt).toLocaleTimeString("sr-RS", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Session type badge ──────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  "Predavanja":          "bg-blue-50 text-blue-700",
  "Računarske vežbe":    "bg-primary-50 text-primary-700",
  "Auditorne vežbe":     "bg-purple-50 text-purple-700",
  "Labaratorijske vežbe": "bg-amber-50 text-amber-700",
};

function TypeBadge({ type }: { type: string }) {
  const cls = TYPE_COLORS[type] ?? "bg-gray-100 text-gray-600";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${cls}`}>
      {type}
    </span>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function SessionsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessions, setSessions]   = useState<Session[]>([]);
  const [loading, setLoading]     = useState(false);
  const [modalSession, setModalSession] = useState<Session | null>(null);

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

  const openModal = useCallback((s: Session) => setModalSession(s), []);
  const closeModal = useCallback(() => setModalSession(null), []);

  return (
    <Layout>
      {modalSession && subjectId && (
        <AttendanceModal
          session={modalSession}
          subjectId={subjectId}
          onClose={closeModal}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title="Termini"
          subtitle={loading ? "" : `${sessions.length} termina`}
          action={<SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" />}
        />

        {loading ? (
          <SkeletonTable rows={5} cols={4} />
        ) : !subjectId ? (
          <EmptyState message="Odaberite predmet" />
        ) : sessions.length === 0 ? (
          <EmptyState message="Nema kreiranih termina za ovaj predmet." />
        ) : (
          <>
            {/* ── Desktop table ── */}
            <div className="card overflow-hidden p-0 hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Tip</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ističe</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Kreiran</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Prisustvo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {sessions.map((s) => {
                      const expired = new Date() > new Date(s.qrExpiresAt);
                      const active = s.isActive && !expired;
                      return (
                        <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="px-4 py-3">
                            <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                              <span className="text-xs font-bold text-primary-700">Termin&nbsp;{s.sessionNumber}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <TypeBadge type={s.sessionType} />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {new Date(s.qrExpiresAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "2-digit" })}&nbsp;
                            {new Date(s.qrExpiresAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-400">
                            {new Date(s.createdAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => openModal(s)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              <Users size={13} />
                              Vidi prisustvo
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── Mobile cards ── */}
            <div className="space-y-3 md:hidden">
              {sessions.map((s) => {
                const expired = new Date() > new Date(s.qrExpiresAt);
                const active = s.isActive && !expired;
                return (
                  <div key={s.id} className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
                    {/* Top row: number + status */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold text-primary-700">Termin&nbsp;{s.sessionNumber}</span>
                        </div>
                        <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
                      </div>
                      <TypeBadge type={s.sessionType} />
                    </div>

                    {/* Dates */}
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>
                        Ističe:{" "}
                        <span className="text-gray-600 font-medium">
                          {new Date(s.qrExpiresAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "2-digit" })}{" "}
                          {new Date(s.qrExpiresAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </span>
                      <span>
                        {new Date(s.createdAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                      </span>
                    </div>

                    {/* Action */}
                    <button
                      onClick={() => openModal(s)}
                      className="w-full flex items-center justify-center gap-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 py-2 rounded-xl transition-colors"
                    >
                      <Users size={15} />
                      Vidi prisustvo
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
