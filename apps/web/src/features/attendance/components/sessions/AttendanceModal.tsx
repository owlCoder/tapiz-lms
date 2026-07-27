import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Select, X } from "@tapizlabs/ui";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import type { Student } from "../../../../shared/models/Student";
import type { Session } from "../../../../shared/models/Session";
import { qk } from "../../../../shared/queryKeys";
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

export function AttendanceModal({ session, enrolledStudents, onClose }: Props) {
  const { t } = useTranslation("attendance");
  const [tab, setTab] = useState<AttendanceTab>("svi");
  const [search, setSearch] = useState("");
  const [grupaFilter, setGrupaFilter] = useState<number | null>(null);

  const { data: attendances = [], isLoading: loading } = useQuery({
    queryKey: qk.attendanceBySession(session.id),
    queryFn: () => attendanceService.getBySession(session.id).then((r) => r.data),
    staleTime: 30 * 1000,
  });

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
    <div className="fixed inset-0 z-300 flex items-end justify-center bg-ink-000/58 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("filters.sessionNumber", { number: session.sessionNumber })}
        className="relative isolate flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border/65 bg-ink-200 shadow-(--tapiz-shadow-lg) animate-scale-in sm:max-w-lg sm:rounded-2xl"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
          <span className="absolute -right-8 -top-8 h-24 w-24 rotate-12 rounded-full border-2 border-current opacity-[0.05]" />
          <span className="absolute -bottom-10 -left-8 h-24 w-24 -rotate-12 rounded-3xl border-2 border-current opacity-[0.035]" />
        </div>

        <div className="relative z-10"><AttendanceModalHeader session={session} onClose={onClose} /></div>

        <div className="relative z-10 flex flex-1 flex-col overflow-hidden">
          {loading ? (
            <AttendanceModalSkeleton />
          ) : (
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Summary chips */}
              <div className="flex gap-2 px-5 pt-3 pb-0 shrink-0 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-good/25 bg-good/10 text-good text-xs font-medium px-2.5 py-1">
                  <CheckCircle size={12} />{t("modal.presentBadge", { count: presentCount })}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-warn/25 bg-warn/10 text-warn text-xs font-medium px-2.5 py-1">
                  <X size={12} />{t("modal.absentBadge", { count: absentCount })}
                </span>
              </div>

              {/* Tabs */}
              <div role="tablist" className="mx-5 mt-3 flex shrink-0 gap-1 rounded-xl border border-border/55 bg-ink-300/45 p-1">
                {tabs.map((tabItem) => (
                  <button key={tabItem.id} onClick={() => handleTabChange(tabItem.id)}
                    role="tab"
                    aria-selected={tab === tabItem.id}
                    title={tabItem.tooltip}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      tab === tabItem.id ? "border border-primary-300/30 bg-primary-300/12 text-primary-300" : "border border-transparent text-txt-3 hover:bg-ink-400/70 hover:text-txt-2"
                    }`}>
                    {tabItem.label}
                  </button>
                ))}
              </div>

              {/* Group filter */}
              {availableGroups.length > 0 && (
                <div className="px-5 pt-2 pb-0 shrink-0">
                  <Select
                    value={grupaFilter ?? ""}
                    onChange={(e) => setGrupaFilter(e.target.value === "" ? null : Number(e.target.value))}
                    className="h-9 w-full rounded-lg border border-border-hi/75 bg-ink-300/55 px-3 text-xs-plus text-txt-1 outline-none transition-colors focus:border-primary-300"
                  >
                    <option value="">{t("modal.allGroups")}</option>
                    {availableGroups.map(g => (
                      <option key={g} value={g}>{t("modal.group", { number: g })}</option>
                    ))}
                  </Select>
                </div>
              )}

              {/* Search */}
              {presentCount + absentCount > 0 && (
                <div className="px-5 pt-2 pb-0 shrink-0">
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
