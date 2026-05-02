import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { CheckCircle, X } from "../icons";
import { SearchInput } from "../shared/SearchInput";
import { attendanceService } from "../../services/attendanceService";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import type { Session } from "../../models/sessions/Session";
import { matchesQuery } from "../../utils/search";
import { AttendanceModalSkeleton } from "../ui/skeleton/ModalSkeletons";
import { AttendanceModalHeader } from "./AttendanceModalHeader";
import { AttendanceTabContent, type AttendanceStudent, type AllRow } from "./AttendanceTabContent";

type AttendanceTab = "svi" | "prisutni" | "odsutni";

interface Props {
  session: Session;
  subjectId: number;
  enrolledStudents: Student[];
  onClose: () => void;
}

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
    return () => { cancelled = true; };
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

  const filteredAll = useMemo((): AllRow[] => {
    const present = filteredPresent.map((a): AllRow => ({ kind: "prisutan" as const, key: a.id, student: a.student, time: a.recordedAt }));
    const absent = filteredAbsent.map((s): AllRow => ({ kind: "odsutan" as const, key: -s.id, student: s as AttendanceStudent, time: null }));
    return [...present, ...absent].sort((a, b) => a.student.lastName.localeCompare(b.student.lastName, "sr"));
  }, [filteredPresent, filteredAbsent]);

  const presentCount = attendances.length;
  const absentCount = absentStudents.length;

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "svi", label: `Svi (${presentCount + absentCount})` },
    { id: "prisutni", label: `Prisutni (${presentCount})` },
    { id: "odsutni", label: `Odsutni (${absentCount})` },
  ];

  const handleTabChange = (t: AttendanceTab) => { setTab(t); setSearch(""); };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[80vh]"
        style={{ animation: "var(--animate-scale-in)" }}>

        <AttendanceModalHeader session={session} onClose={onClose} />

        <div className="relative flex flex-col flex-1 overflow-hidden">
          {loading ? (
            <AttendanceModalSkeleton />
          ) : (
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Summary chips */}
              <div className="flex gap-2 px-5 pt-3 pb-0 shrink-0">
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-medium px-2.5 py-1 rounded-lg">
                  <CheckCircle size={12} />{presentCount} prisutnih
                </span>
                <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-medium px-2.5 py-1 rounded-lg">
                  <X size={12} />{absentCount} odsutnih
                </span>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 px-5 pt-3 pb-0 shrink-0">
                {tabs.map((t) => (
                  <button key={t.id} onClick={() => handleTabChange(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      tab === t.id ? "bg-primary-50 text-primary-700" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    }`}>
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Search */}
              {presentCount + absentCount > 0 && (
                <div className="px-5 pt-3 pb-0 shrink-0">
                  <SearchInput value={search} onChange={setSearch} placeholder="Pretražite po imenu, smeru, indeksu..." />
                </div>
              )}

              {/* Content */}
              <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3">
                <AttendanceTabContent
                  tab={tab} search={search}
                  presentCount={presentCount} absentCount={absentCount}
                  filteredPresent={filteredPresent} filteredAbsent={filteredAbsent} filteredAll={filteredAll}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
