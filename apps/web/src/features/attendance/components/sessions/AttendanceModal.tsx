import { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { CheckCircle, X } from "../../../../shared/components/icons";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { attendanceService } from "../../services/attendanceService";
import type { Attendance } from "../../../../shared/models/Attendance";
import type { Student } from "../../../../shared/models/Student";
import type { Session } from "../../../../shared/models/Session";
import { matchesQuery } from "../../../../utils/search";
import { AttendanceModalSkeleton } from "../../../../shared/components/ui/skeleton/ModalSkeletons";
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
  const { t } = useTranslation("attendance");
  const [tab, setTab] = useState<AttendanceTab>("svi");
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [grupaFilter, setGrupaFilter] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const r = await attendanceService.getAllFlat(subjectId);
        if (!cancelled) {
          const filtered = r.data.filter((a) => a.session.id === session.id);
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

  const availableGroups = useMemo(() => {
    const groups = new Set<number>();
    enrolledStudents.forEach(s => { if (s.grupa) groups.add(s.grupa); });
    return Array.from(groups).sort((a, b) => a - b);
  }, [enrolledStudents]);

  const filteredPresent = useMemo(() => {
    return attendances.filter((a) => {
      if (grupaFilter !== null && a.student.grupa !== grupaFilter) return false;
      if (!search) return true;
      return matchesQuery(search, a.student.firstName, a.student.lastName, a.student.smer, String(a.student.indexNumber));
    });
  }, [attendances, search, grupaFilter]);

  const filteredAbsent = useMemo(() => {
    return absentStudents.filter((s) => {
      if (grupaFilter !== null && s.grupa !== grupaFilter) return false;
      if (!search) return true;
      return matchesQuery(search, s.firstName, s.lastName, s.smer, String(s.indexNumber));
    });
  }, [absentStudents, search, grupaFilter]);

  const filteredAll = useMemo((): AllRow[] => {
    const present = filteredPresent.map((a): AllRow => ({ kind: "prisutan" as const, key: a.id, student: a.student, time: a.recordedAt }));
    const absent = filteredAbsent.map((s): AllRow => ({ kind: "odsutan" as const, key: -s.id, student: s as AttendanceStudent, time: null }));
    return [...present, ...absent].sort((a, b) => a.student.lastName.localeCompare(b.student.lastName, "sr"));
  }, [filteredPresent, filteredAbsent]);

  const presentCount = attendances.length;
  const absentCount = absentStudents.length;

  const tabs: { id: AttendanceTab; label: string; tooltip: string }[] = [
    { id: "svi", label: t("modal.tabAll", { count: presentCount + absentCount }), tooltip: t("modal.tabAllTooltip") },
    { id: "prisutni", label: t("modal.tabPresent", { count: presentCount }), tooltip: t("modal.tabPresentTooltip") },
    { id: "odsutni", label: t("modal.tabAbsent", { count: absentCount }), tooltip: t("modal.tabAbsentTooltip") },
  ];

  const handleTabChange = (t: AttendanceTab) => { setTab(t); setSearch(""); setGrupaFilter(null); };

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
              <div className="flex gap-2 px-5 pt-3 pb-0 shrink-0 flex-wrap">
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-medium px-2.5 py-1 rounded-lg">
                  <CheckCircle size={12} />{presentCount} prisutnih
                </span>
                <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-medium px-2.5 py-1 rounded-lg">
                  <X size={12} />{absentCount} odsutnih
                </span>
              </div>

              {/* Group filter */}
              {availableGroups.length > 0 && (
                <div className="flex gap-1.5 px-5 pt-2 pb-0 shrink-0 flex-wrap">
                  <button
                    onClick={() => setGrupaFilter(null)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${grupaFilter === null ? "bg-primary-100 text-primary-700" : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"}`}
                  >
                    Sve grupe
                  </button>
                  {availableGroups.map(g => (
                    <button
                      key={g}
                      onClick={() => setGrupaFilter(grupaFilter === g ? null : g)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${grupaFilter === g ? "bg-primary-100 text-primary-700" : "text-gray-400 hover:bg-gray-100 hover:text-gray-600"}`}
                    >
                      Grupa {g}
                    </button>
                  ))}
                </div>
              )}

              {/* Tabs */}
              <div className="flex gap-1 px-5 pt-3 pb-0 shrink-0">
                {tabs.map((tabItem) => (
                  <Tooltip key={tabItem.id} text={tabItem.tooltip} position="bottom">
                    <button onClick={() => handleTabChange(tabItem.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        tab === tabItem.id ? "bg-primary-50 text-primary-700" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                      }`}>
                      {tabItem.label}
                    </button>
                  </Tooltip>
                ))}
              </div>

              {/* Search */}
              {presentCount + absentCount > 0 && (
                <div className="px-5 pt-3 pb-0 shrink-0">
                  <SearchInput value={search} onChange={setSearch} placeholder={t("modal.searchPlaceholder")} />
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
