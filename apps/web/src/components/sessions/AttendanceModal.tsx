// Modal showing who attended a session, with search, tabs, and a doughnut chart.
import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, CheckCircle, Users, Info } from "../icons";
import { SearchInput } from "../shared/SearchInput";
import { attendanceService } from "../../services/attendanceService";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import type { Session } from "../../models/sessions/Session";
import { matchesQuery } from "../../utils/search";
import { AttendanceDonutChart } from "./AttendanceDonutChart";
import { PresentStudentRow, AbsentStudentRow } from "./AttendanceStudentRow";

type AttendanceTab = "svi" | "prisutni" | "odsutni";

interface Props {
  session: Session;
  subjectId: number;
  enrolledStudents: Student[];
  onClose: () => void;
}

// ── empty / loading states ─────────────────────────────────────────────────────

function EmptyResult({ message }: { message: string }) {
  return (
    <div className="py-8 text-center">
      <div className="flex flex-col items-center justify-center gap-2 text-gray-500">
        <Info size={20} className="text-primary-500" />
        <p className="text-sm">{message}</p>
      </div>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-10">
      <span className="w-6 h-6 rounded-full border-2 border-primary-600 border-t-transparent animate-spin" />
    </div>
  );
}

// ── main component ─────────────────────────────────────────────────────────────

export function AttendanceModal({ session, subjectId, enrolledStudents, onClose }: Props) {
  const [tab, setTab] = useState<AttendanceTab>("svi");
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const r = await attendanceService.getAll(subjectId);
        if (!cancelled) {
          const filtered = (r.data as Attendance[]).filter((a) => a.session.id === session.id);
          setAttendances(filtered);
        }
      } catch {
        if (!cancelled) setAttendances([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.id, subjectId]);

  const presentIds = useMemo(() => new Set(attendances.map((a) => a.student.id)), [attendances]);
  const absentStudents = useMemo(
    () => enrolledStudents.filter((s) => !presentIds.has(s.id)),
    [enrolledStudents, presentIds]
  );

  const filteredPresent = useMemo(() => {
    if (!search) return attendances;
    return attendances.filter((a) =>
      matchesQuery(search, a.student.firstName, a.student.lastName, a.student.smer, String(a.student.indexNumber))
    );
  }, [attendances, search]);

  const filteredAbsent = useMemo(() => {
    if (!search) return absentStudents;
    return absentStudents.filter((s) =>
      matchesQuery(search, s.firstName, s.lastName, s.smer, String(s.indexNumber))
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

  const presentCount = attendances.length;
  const absentCount = absentStudents.length;
  const showChart = !search && presentCount + absentCount > 0;

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "svi", label: `Svi (${presentCount + absentCount})` },
    { id: "prisutni", label: `Prisutni (${presentCount})` },
    { id: "odsutni", label: `Odsutni (${absentCount})` },
  ];

  const handleTabChange = (t: AttendanceTab) => {
    setTab(t);
    setSearch("");
  };

  // ── list render helpers ──────────────────────────────────────────────────────

  function StudentList({ children }: { children: React.ReactNode }) {
    return (
      <div className="border border-gray-100 rounded-xl divide-y divide-primary-50 overflow-hidden">
        {children}
      </div>
    );
  }

  function renderAllTab() {
    if (filteredAll.length === 0) {
      return (
        <EmptyResult
          message={
            search ? `Nema rezultata za "${search}".` : "Nema evidentiranih prisustva za ovaj termin."
          }
        />
      );
    }
    return (
      <>
        {showChart && <AttendanceDonutChart presentCount={presentCount} absentCount={absentCount} />}
        <StudentList>
          {filteredAll.map((row) =>
            row.kind === "prisutan" ? (
              <PresentStudentRow
                key={row.key}
                id={row.student.id}
                firstName={row.student.firstName}
                lastName={row.student.lastName}
                smer={row.student.smer}
                indexNumber={row.student.indexNumber}
                enrollmentYear={row.student.enrollmentYear}
                recordedAt={row.time!}
              />
            ) : (
              <AbsentStudentRow
                key={row.key}
                firstName={row.student.firstName}
                lastName={row.student.lastName}
                smer={row.student.smer}
                indexNumber={row.student.indexNumber}
                enrollmentYear={row.student.enrollmentYear}
              />
            )
          )}
        </StudentList>
      </>
    );
  }

  function renderPresentTab() {
    if (filteredPresent.length === 0) {
      return (
        <EmptyResult
          message={
            search ? `Nema rezultata za "${search}".` : "Nema evidentiranih prisustva za ovaj termin."
          }
        />
      );
    }
    return (
      <>
        {showChart && <AttendanceDonutChart presentCount={presentCount} absentCount={absentCount} />}
        <StudentList>
          {filteredPresent.map((a) => (
            <PresentStudentRow
              key={a.id}
              id={a.student.id}
              firstName={a.student.firstName}
              lastName={a.student.lastName}
              smer={a.student.smer}
              indexNumber={a.student.indexNumber}
              enrollmentYear={a.student.enrollmentYear}
              recordedAt={a.recordedAt}
            />
          ))}
        </StudentList>
      </>
    );
  }

  function renderAbsentTab() {
    if (filteredAbsent.length === 0) {
      if (search) return <EmptyResult message={`Nema rezultata za "${search}".`} />;
      return (
        <div className="py-8 text-center">
          <span className="flex flex-col items-center gap-1">
            <CheckCircle size={32} className="text-emerald-400" />
            <p className="text-sm text-gray-500">Svi studenti su prisutni!</p>
          </span>
        </div>
      );
    }
    return (
      <>
        {showChart && <AttendanceDonutChart presentCount={presentCount} absentCount={absentCount} />}
        <StudentList>
          {filteredAbsent.map((s) => (
            <AbsentStudentRow
              key={s.id}
              firstName={s.firstName}
              lastName={s.lastName}
              smer={s.smer}
              indexNumber={s.indexNumber}
              enrollmentYear={s.enrollmentYear}
            />
          ))}
        </StudentList>
      </>
    );
  }

  // ── portal + OPACITY-BASED LOADING (no flicker) ──────────────────────────────

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[80vh]"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Header – uvek vidljiv */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
              <Users size={16} className="text-primary-700" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Termin #{session.sessionNumber}</p>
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

        {/* Content wrapper with opacity transition – always mounted, only hidden while loading */}
        <div
          className="relative flex flex-col flex-1 overflow-hidden transition-opacity duration-200 ease-out"
          style={{ opacity: loading ? 0 : 1 }}
        >
          {/* Spinner overlay (centered, absolute) – only visible when loading */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-10">
              <LoadingSpinner />
            </div>
          )}

          {/* Normal content – always rendered, but hidden behind spinner while loading */}
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Summary chips */}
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
            {presentCount + absentCount > 0 && (
              <div className="px-5 pt-3 pb-0 shrink-0">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Pretražite po imenu, smeru, indeksu..."
                />
              </div>
            )}

            {/* Content (tabs rendering) */}
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
              {tab === "svi"
                ? renderAllTab()
                : tab === "prisutni"
                ? renderPresentTab()
                : renderAbsentTab()}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}