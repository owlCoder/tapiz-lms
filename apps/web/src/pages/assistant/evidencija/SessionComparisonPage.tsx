import { useState, useMemo } from "react";
import { InfoBanner } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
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
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { PlanGate } from "../../../features/plan";

type CompareGroup = "both" | "only-a" | "only-b" | "neither";
const PAGE_SIZE = 12;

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
  const [page, setPage] = useState(1);

  const { data: sessions = [] } = useSessions(subjectId);
  const { data: matrix, isLoading } = useAttendanceMatrix(subjectId);

  const handleSubjectChange = (id: number | null) => {
    setSubjectId(id);
    setSessionA(null);
    setSessionB(null);
    setActiveGroup("both");
    setSearch("");
    setPage(1);
  };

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
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const paginatedList = activeList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleGroupChange = (group: CompareGroup) => {
    setActiveGroup(group);
    setSearch("");
    setPage(1);
  };

  return (
    <Layout wide>
      <PlanGate feature="analytics">
      <div className="space-y-4">
        <PageHeader
          icon={<Compare size={18} className="text-primary-600 mt-0.5" />}
          title={t("session.comparisonPage.title")}
          subtitle={t("session.comparisonPage.subtitle")}
        />

        <InfoBanner text={t("session.comparisonPage.info")} />

        <SubjectSelector
          value={subjectId}
          onChange={handleSubjectChange}
          role="assistant"
          className="w-full"
        />

        {/* Selector card */}
        <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-border-hi bg-ink-200 text-primary-300">
              <Compare size={16} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-txt-1">{t("session.comparisonPage.selectorTitle")}</h3>
              <p className="mt-0.5 text-xs text-primary-300">{t("session.comparisonPage.selectorSubtitle")}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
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
              <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-border-hi bg-ink-200 text-primary-300">
                <Compare size={13} />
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
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <span className="border border-[rgba(94,231,255,0.16)] bg-[rgba(94,231,255,0.08)] px-2.5 py-1 text-xs font-medium text-primary-300">
                A: #{sessionAMeta.sessionNumber} — {sessionAMeta.sessionType}
              </span>
              <span className="text-xs font-bold text-txt-4">vs</span>
              <span className="border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                B: #{sessionBMeta.sessionNumber} — {sessionBMeta.sessionType}
              </span>
            </div>
          )}
        </div>

        {!bothSelected && (
          <div className="border border-border-hi bg-ink-300">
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
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800 sm:flex">
                {TAB_CONFIG.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => handleGroupChange(tab.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-all sm:flex-1 ${
                      activeGroup === tab.id
                        ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100"
                        : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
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
              <div className="mb-4">
                <SearchInput
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder={t("session.comparisonPage.searchPlaceholder")}
                />
              </div>

              {activeList.length === 0 ? (
                <NoStudentsState message={search ? t("session.comparisonPage.emptySearch") : t("session.comparisonPage.emptyGroup")} />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2 2xl:grid-cols-3">
                  {paginatedList.map((row, i) => (
                    <ComparisonStudentRow key={row.studentId} row={row} delay={i * 20} />
                  ))}
                  </div>
                  {totalPages > 1 && (
                    <div className="mt-4 pt-2">
                      <Pagination
                        page={page}
                        totalPages={totalPages}
                        onChange={setPage}
                        totalItems={activeList.length}
                        pageSize={PAGE_SIZE}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
      </PlanGate>
    </Layout>
  );
}
