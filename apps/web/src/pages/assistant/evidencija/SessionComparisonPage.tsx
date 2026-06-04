import { useState, useMemo, useEffect } from "react";
import { InfoBanner } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { useMySubjects } from "../../../features/subjects";
import { Skeleton } from "@tapizlabs/ui";
import { KpiCard } from "../../../features/analytics";
import { useSessions } from "../../../features/attendance";
import { useAttendanceMatrix } from "../../../features/attendance";
import { Compare, Info } from "@tapizlabs/ui";
import { NoStudentsState } from "../../../shared/components/shared/NoStudentsState";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { Tooltip } from "@tapizlabs/ui";
import { SessionPicker } from "../../../features/analytics";
import { ComparisonResultSkeleton } from "../../../features/analytics";
import { ComparisonStudentRow } from "../../../features/analytics";
import { AttendanceMatrixRow } from "../../../shared/models/AttendanceStats";

type CompareGroup = "both" | "only-a" | "only-b" | "neither";

const TAB_CONFIG: { id: CompareGroup; badgeActive: string; labelKey: string; tooltipKey: string }[] = [
  { id: "both",    badgeActive: "bg-emerald-100 text-emerald-700", labelKey: "session.comparisonPage.tabBoth",    tooltipKey: "session.comparisonPage.tooltipBoth"    },
  { id: "only-a",  badgeActive: "bg-primary-100 text-primary-700", labelKey: "session.comparisonPage.tabOnlyA",   tooltipKey: "session.comparisonPage.tooltipOnlyA"   },
  { id: "only-b",  badgeActive: "bg-amber-100 text-amber-700",     labelKey: "session.comparisonPage.tabOnlyB",   tooltipKey: "session.comparisonPage.tooltipOnlyB"   },
  { id: "neither", badgeActive: "bg-red-100 text-red-600",         labelKey: "session.comparisonPage.tabNeither", tooltipKey: "session.comparisonPage.tooltipNeither" },
];


export default function SessionComparisonPage() {
  const { t } = useTranslation("misc");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessionA, setSessionA] = useState<number | null>(null);
  const [sessionB, setSessionB] = useState<number | null>(null);
  const [activeGroup, setActiveGroup] = useState<CompareGroup>("both");
  const [search, setSearch] = useState("");

  const { data: rawSubjects = [], isLoading: loadingSubjects } = useMySubjects();
  const subjects = useMemo(
    () => [...rawSubjects].filter((s) => s.isActive !== false).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [rawSubjects],
  );

  useEffect(() => {
    if (!subjectId && subjects.length > 0) setSubjectId(subjects[0].id);
  }, [subjectId, subjects]);

  const { data: sessions = [] } = useSessions(subjectId);
  const { data: matrix, isLoading } = useAttendanceMatrix(subjectId);

  const bothSelected = sessionA !== null && sessionB !== null;

  const groups = useMemo(() => {
    if (!matrix || !bothSelected) return { both: [], onlyA: [], onlyB: [], neither: [] };
    const both: AttendanceMatrixRow[] = [];
    const onlyA: AttendanceMatrixRow[] = [];
    const onlyB: AttendanceMatrixRow[] = [];
    const neither: AttendanceMatrixRow[] = [];
    for (const row of matrix.rows) {
      const inA = row.sessions[sessionA!] ?? false;
      const inB = row.sessions[sessionB!] ?? false;
      if (inA && inB) both.push(row);
      else if (inA) onlyA.push(row);
      else if (inB) onlyB.push(row);
      else neither.push(row);
    }
    return { both, onlyA, onlyB, neither };
  }, [matrix, sessionA, sessionB, bothSelected]);

  const counts: Record<CompareGroup, number> = {
    "both":    groups.both.length,
    "only-a":  groups.onlyA.length,
    "only-b":  groups.onlyB.length,
    "neither": groups.neither.length,
  };

  const rawList: AttendanceMatrixRow[] =
    activeGroup === "both"    ? groups.both :
    activeGroup === "only-a"  ? groups.onlyA :
    activeGroup === "only-b"  ? groups.onlyB :
    groups.neither;

  const activeList = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return rawList;
    return rawList.filter(
      (r) =>
        r.firstName.toLowerCase().includes(q) ||
        r.lastName.toLowerCase().includes(q) ||
        `${r.smer} ${r.indexNumber}/${r.enrollmentYear}`.toLowerCase().includes(q)
    );
  }, [rawList, search]);

  const sessionAMeta = sessions.find((s) => s.id === sessionA);
  const sessionBMeta = sessions.find((s) => s.id === sessionB);

  const handleGroupChange = (group: CompareGroup) => {
    setActiveGroup(group);
    setSearch("");
  };

  return (
    <Layout wide>
      <div className="space-y-4">
        <PageHeader
          icon={<Compare size={18} className="text-primary-600 mt-0.5" />}
          title={t("session.comparisonPage.title")}
          subtitle={t("session.comparisonPage.subtitle")}
        />

        <InfoBanner text={t("session.comparisonPage.info")} />

        {/* Selector card */}
        <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary-50 shrink-0">
              <Compare size={16} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{t("session.comparisonPage.selectorTitle")}</h3>
              <p className="text-xs text-gray-400 mt-0.5">{t("session.comparisonPage.selectorSubtitle")}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="sm:flex-4 min-w-0">
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">{t("session.comparisonPage.subjectLabel")}</label>
              {loadingSubjects ? (
                <Skeleton className="h-11 w-full" />
              ) : (
                <select
                  className="input-field w-full"
                  value={subjectId ?? ""}
                  onChange={(e) => { setSubjectId(Number(e.target.value)); setSessionA(null); setSessionB(null); }}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} {s.academicYear}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="hidden sm:block w-px self-stretch bg-gray-100 my-0.5" />

            <SessionPicker
              label={t("session.comparisonPage.termA")}
              sessions={sessions}
              value={sessionA}
              onChange={setSessionA}
              excludeId={sessionB}
              colorClass="text-primary-600"
              className="sm:flex-3 min-w-0"
            />

            <div className="flex sm:items-end sm:pb-2.5 justify-center">
              <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                <Compare size={13} className="text-gray-400" />
              </div>
            </div>

            <SessionPicker
              label={t("session.comparisonPage.termB")}
              sessions={sessions}
              value={sessionB}
              onChange={setSessionB}
              excludeId={sessionA}
              colorClass="text-amber-600"
              className="sm:flex-3 min-w-0"
            />
          </div>

          {bothSelected && sessionAMeta && sessionBMeta && (
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-gray-100">
              <span className="text-xs px-2.5 py-1 rounded-lg bg-primary-50 text-primary-700 font-medium border border-primary-100">
                A: #{sessionAMeta.sessionNumber} — {sessionAMeta.sessionType}
              </span>
              <span className="text-xs text-gray-300 font-bold">vs</span>
              <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-medium border border-amber-100">
                B: #{sessionBMeta.sessionNumber} — {sessionBMeta.sessionType}
              </span>
            </div>
          )}
        </div>

        {!bothSelected && (
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm">
            <EmptyState
              icon={<Compare size={38} className="text-primary-300" />}
              message={t("session.comparisonPage.selectBoth")}
            />
          </div>
        )}

        {bothSelected && isLoading && <ComparisonResultSkeleton />}

        {bothSelected && !isLoading && matrix && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiCard label={t("session.comparisonPage.kpiBoth")}    value={counts["both"]}    color="text-emerald-600" delay={0}   />
              <KpiCard label={t("session.comparisonPage.kpiOnlyA")}   value={counts["only-a"]}  color="text-primary-700" delay={60}  />
              <KpiCard label={t("session.comparisonPage.kpiOnlyB")}   value={counts["only-b"]}  color="text-amber-600"   delay={120} />
              <KpiCard label={t("session.comparisonPage.kpiNeither")} value={counts["neither"]} color="text-red-500"     delay={180} />
            </div>

            {/* Student list card with tabs */}
            <div className="card">
              {/* Tabs */}
              <div className="grid grid-cols-2 sm:flex gap-1 bg-gray-100 p-1 rounded-xl mb-4">
                {TAB_CONFIG.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => handleGroupChange(tab.id)}
                    className={`sm:flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-sm font-medium transition-all ${
                      activeGroup === tab.id
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <span className="truncate">{t(tab.labelKey)}</span>
                    <span className={`shrink-0 text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                      activeGroup === tab.id ? tab.badgeActive : "bg-gray-200 text-gray-500"
                    }`}>
                      {counts[tab.id]}
                    </span>
                    <Tooltip text={t(tab.tooltipKey)} position="top" width="max-w-[220px]">
                      <Info size={12} className="shrink-0 opacity-40" />
                    </Tooltip>
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="mb-3">
                <SearchInput
                  value={search}
                  onChange={(v) => setSearch(v)}
                  placeholder={t("session.comparisonPage.searchPlaceholder")}
                />
              </div>

              {activeList.length === 0 ? (
                <NoStudentsState message={search ? t("session.comparisonPage.emptySearch") : t("session.comparisonPage.emptyGroup")} />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5">
                  {activeList.map((row, i) => (
                    <ComparisonStudentRow key={row.studentId} row={row} delay={i * 20} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}



