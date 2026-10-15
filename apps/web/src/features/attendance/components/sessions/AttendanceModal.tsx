import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { SegmentedTabs, Select, SidePanel, StatusBadge, Users } from "@tapizlabs/ui";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import type { Student } from "../../../../shared/models/Student";
import type { Session } from "../../../../shared/models/Session";
import { qk } from "../../../../shared/queryKeys";
import { matchesQuery } from "../../../../utils/search";
import { AttendanceModalSkeleton } from "../../../../shared/components/ui/skeleton/ModalSkeletons";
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

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "svi", label: t("modal.tabAll", { count: presentCount + absentCount }) },
    { id: "prisutni", label: t("modal.tabPresent", { count: presentCount }) },
    { id: "odsutni", label: t("modal.tabAbsent", { count: absentCount }) },
  ];

  const handleTabChange = (t: AttendanceTab) => { setTab(t); setSearch(""); setGrupaFilter(null); };

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("filters.sessionNumber", { number: session.sessionNumber })}
      subtitle={t(`sessionTypes.${session.sessionType}`, { defaultValue: session.sessionType })}
      icon={<Users size={20} />}
      width="md"
    >
      {loading ? (
        <AttendanceModalSkeleton />
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <StatusBadge variant="success" label={t("modal.presentBadge", { count: presentCount })} />
            <StatusBadge variant="warning" label={t("modal.absentBadge", { count: absentCount })} />
          </div>

          <SegmentedTabs
            items={tabs}
            activeId={tab}
            onChange={(id) => handleTabChange(id as AttendanceTab)}
            size="sm"
          />

          {availableGroups.length > 0 && (
            <Select
              value={grupaFilter ?? ""}
              onChange={(e) => setGrupaFilter(e.target.value === "" ? null : Number(e.target.value))}
              aria-label={t("modal.allGroups")}
            >
              <option value="">{t("modal.allGroups")}</option>
              {availableGroups.map(g => (
                <option key={g} value={g}>{t("modal.group", { number: g })}</option>
              ))}
            </Select>
          )}

          {presentCount + absentCount > 0 && (
            <SearchInput value={search} onChange={setSearch} placeholder={t("modal.searchPlaceholder")} />
          )}

          <div className="space-y-3">
            <AttendanceTabContent
              tab={tab} search={search}
              presentCount={presentCount} absentCount={absentCount}
              filteredPresent={filteredPresent} filteredAbsent={filteredAbsent} filteredAll={filteredAll}
            />
          </div>
        </div>
      )}
    </SidePanel>
  );
}
