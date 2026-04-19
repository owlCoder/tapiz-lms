import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Doughnut } from "react-chartjs-2";
import type { TooltipItem } from "chart.js";
import { X, CheckCircle, Users, Info } from "../../components/icons";
import { SearchInput } from "../../components/shared/SearchInput";
import { attendanceService } from "../../services/attendanceService";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import type { Session } from "../../models/sessions/Session";
import { matchesQuery } from "../../utils/search";

type AttendanceTab = "svi" | "prisutni" | "odsutni";

interface AttendanceModalProps {
  session: Session;
  subjectId: number;
  enrolledStudents: Student[];
  onClose: () => void;
}

export function AttendanceModal({
  session,
  subjectId,
  enrolledStudents,
  onClose,
}: AttendanceModalProps) {
  const [tab, setTab] = useState<AttendanceTab>("svi");
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const r = await attendanceService.getAll(subjectId);
        if (!cancelled) {
          setAttendances(
            (r.data as Attendance[]).filter((a) => a.session.id === session.id)
          );
        }
      } catch {
        if (!cancelled) setAttendances([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [session.id, subjectId]);

  const presentIds = useMemo(
    () => new Set(attendances.map((a) => a.student.id)),
    [attendances]
  );

  const absentStudents = useMemo(
    () => enrolledStudents.filter((s) => !presentIds.has(s.id)),
    [enrolledStudents, presentIds]
  );

  const presentCount = attendances.length;
  const absentCount = absentStudents.length;

  const filteredPresent = useMemo(() => {
    if (!search) return attendances;
    return attendances.filter((a) =>
      matchesQuery(
        search,
        a.student.firstName,
        a.student.lastName,
        a.student.smer,
        String(a.student.indexNumber)
      )
    );
  }, [attendances, search]);

  const filteredAbsent = useMemo(() => {
    if (!search) return absentStudents;
    return absentStudents.filter((s) =>
      matchesQuery(
        search,
        s.firstName,
        s.lastName,
        s.smer,
        String(s.indexNumber)
      )
    );
  }, [absentStudents, search]);

  const filteredAll = useMemo(() => {
    const present = filteredPresent.map((a) => ({
      kind: "prisutan" as const,
      key: a.id,
      student: a.student,
      time: a.recordedAt,
    }));
    const absent = filteredAbsent.map((s) => ({
      kind: "odsutan" as const,
      key: -s.id,
      student: s,
      time: null,
    }));
    return [...present, ...absent].sort((a, b) =>
      a.student.lastName.localeCompare(b.student.lastName, "sr")
    );
  }, [filteredPresent, filteredAbsent]);

  const handleTabChange = (t: AttendanceTab) => {
    setTab(t);
    setSearch("");
  };

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "svi", label: `Svi (${presentCount + absentCount})` },
    { id: "prisutni", label: `Prisutni (${presentCount})` },
    { id: "odsutni", label: `Odsutni (${absentCount})` },
  ];

  const donutData = {
    labels: ["Prisutni", "Odsutni"],
    datasets: [
      {
        data: [presentCount, absentCount],
        backgroundColor: ["#10b981", "#ef4444"],
        borderWidth: 0,
        cutout: "70%",
        borderRadius: 0,
      },
    ],
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          font: { size: 11 },
          color: "#6b7280",
          usePointStyle: true,
          boxWidth: 8,
        },
      },
      tooltip: {
        callbacks: {
          label: (tooltipItem: TooltipItem<"doughnut">) => {
            const val = tooltipItem.raw as number;
            const total = presentCount + absentCount;
            const percent = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
            return `${tooltipItem.label}: ${val} (${percent}%)`;
          },
        },
      },
    },
  };

  const showChart = !search && presentCount + absentCount > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center max-h-[80vh] sm:max-h-[90vh] bg-black/40 backdrop-blur-sm p-0 sm:p-4"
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

        {/* Summary chips */}
        {!loading && (
          <div className="flex gap-2 px-5 pt-3 pb-0 shrink-0">
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-medium px-2.5 py-1 rounded-lg">
              <CheckCircle size={12} />
              {presentCount} prisutnih
            </span>
            <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-medium px-2.5 py-1 rounded-lg">
              <X size={12} />
              {absentCount} odsutnih
            </span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 px-5 pt-3 pb-0 shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id)}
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

        {/* Search */}
        {!loading && presentCount + absentCount > 0 && (
          <div className="px-5 pt-3 pb-0 shrink-0">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Pretražite po imenu, smeru, indeksu..."
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <span className="w-6 h-6 rounded-full border-2 border-primary-600 border-t-transparent animate-spin" />
            </div>
          ) : tab === "svi" ? (
            filteredAll.length === 0 ? (
              <div className="py-8 text-center">
                <div className="flex flex-col items-center justify-center gap-2 text-gray-500">
                  <Info size={20} className="text-primary-500" />
                  <p className="text-sm">
                    {search
                      ? `Nema rezultata za "${search}".`
                      : "Nema evidentiranih prisustva za ovaj termin."}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {showChart && (
                  <div className="bg-gray-50 rounded-xl p-4 flex justify-center">
                    <div className="w-40 h-40">
                      <Doughnut data={donutData} options={donutOptions} />
                    </div>
                  </div>
                )}
                <div className="border border-gray-100 rounded-xl divide-y divide-gray-50/10 overflow-hidden">
                  {filteredAll.map((row) => (
                    <div key={row.key} className="flex items-center gap-3 px-3 py-2.5">
                      {row.kind === "prisutan" ? (
                        <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                      ) : (
                        <X size={14} className="text-red-400 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {row.student.lastName} {row.student.firstName}
                        </p>
                        <p className="text-xs text-gray-400 font-mono">
                          {row.student.smer} {row.student.indexNumber}/
                          {row.student.enrollmentYear}
                        </p>
                      </div>
                      {row.time && (
                        <span className="text-xs text-gray-400 shrink-0">
                          {new Date(row.time).toLocaleTimeString("sr-RS", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )
          ) : tab === "prisutni" ? (
            filteredPresent.length === 0 ? (
              <div className="py-8 text-center">
                <div className="flex flex-col items-center justify-center gap-2 text-gray-500">
                  <Info size={20} className="text-primary-500" />
                  <p className="text-sm">
                    {search
                      ? `Nema rezultata za "${search}".`
                      : "Nema evidentiranih prisustva za ovaj termin."}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {showChart && (
                  <div className="bg-gray-50 rounded-xl p-4 flex justify-center">
                    <div className="w-40 h-40">
                      <Doughnut data={donutData} options={donutOptions} />
                    </div>
                  </div>
                )}
                <div className="border border-gray-100 rounded-xl divide-y divide-gray-50/10 overflow-hidden">
                  {filteredPresent.map((a) => (
                    <div key={a.id} className="flex items-center gap-3 px-3 py-2.5">
                      <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {a.student.lastName} {a.student.firstName}
                        </p>
                        <p className="text-xs text-gray-400 font-mono">
                          {a.student.smer} {a.student.indexNumber}/
                          {a.student.enrollmentYear}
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
            )
          ) : (
            /* odsutni */
            filteredAbsent.length === 0 ? (
              search ? (
                <div className="py-8 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-gray-500">
                    <Info size={20} className="text-primary-500" />
                    <p className="text-sm">Nema rezultata za "{search}".</p>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center">
                  <span className="flex flex-col items-center gap-1">
                    <CheckCircle size={32} className="text-emerald-400" />
                    <p className="text-sm text-gray-500">Svi studenti su prisutni!</p>
                  </span>
                </div>
              )
            ) : (
              <>
                {showChart && (
                  <div className="bg-gray-50 rounded-xl p-4 flex justify-center">
                    <div className="w-40 h-40">
                      <Doughnut data={donutData} options={donutOptions} />
                    </div>
                  </div>
                )}
                <div className="border border-gray-100 rounded-xl divide-y divide-gray-50/10 overflow-hidden">
                  {filteredAbsent.map((s) => (
                    <div key={s.id} className="flex items-center gap-3 px-3 py-2.5">
                      <X size={14} className="text-red-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {s.lastName} {s.firstName}
                        </p>
                        <p className="text-xs text-gray-400 font-mono">
                          {s.smer} {s.indexNumber}/{s.enrollmentYear}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}