import { useState, useMemo } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { EmptyState, SegmentedTabs, Surface } from "@tapizlabs/ui";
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
import { useMySubjects } from "../../../features/subjects";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

type CompareGroup = "both" | "only-a" | "only-b" | "neither";
const PAGE_SIZE = 12;

const TAB_CONFIG: { id: CompareGroup; labelKey: string; tooltipKey: string }[] = [
  { id: "both", labelKey: "session.comparisonPage.tabBoth", tooltipKey: "session.comparisonPage.tooltipBoth" },
  { id: "only-a", labelKey: "session.comparisonPage.tabOnlyA", tooltipKey: "session.comparisonPage.tooltipOnlyA" },
  { id: "only-b", labelKey: "session.comparisonPage.tabOnlyB", tooltipKey: "session.comparisonPage.tooltipOnlyB" },
  { id: "neither", labelKey: "session.comparisonPage.tabNeither", tooltipKey: "session.comparisonPage.tooltipNeither" },
];


export default function SessionComparisonPage() {
  const { t } = useNamespace(["misc", "attendance"]);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessionA, setSessionA] = useState<number | null>(null);
  const [sessionB, setSessionB] = useState<number | null>(null);
  const [activeGroup, setActiveGroup] = useState<CompareGroup>("both");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: subjects = [], isLoading: subjectsLoading } = useMySubjects();
  const { data: sessions = [], isLoading: loadingSessions } = useSessions(subjectId);
  const { data: matrix, isLoading } = useAttendanceMatrix(subjectId);
  const initialLoading = subjectsLoading
    || (subjectId === null && subjects.length > 0)
    || (subjectId !== null && loadingSessions);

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
      <PlanGate feature="analytics" header={{ icon: <Compare size={18} />, title: t("session.comparisonPage.title"), subtitle: t("session.comparisonPage.subtitle") }}>
      <div className="space-y-4">
        <PageHeader
          icon={<Compare size={18} />}
          title={t("session.comparisonPage.title")}
          subtitle={t("session.comparisonPage.subtitle")}
          aside={(
            <SubjectSelector
              value={subjectId}
              onChange={handleSubjectChange}
              role="assistant"
              className="w-full"
              showLoadingState={false}
            />
          )}
        />

        {initialLoading ? <PageLoadingState /> : (
          <>
        <Surface padding="lg" className="relative overflow-hidden">
          <Compare aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 h-40 w-40 rotate-12 tapiz-glyph-soft" />
          <div className="relative mb-6 flex items-center gap-4">
            <div className="tapiz-icon-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <Compare size={19} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-txt-1">{t("session.comparisonPage.selectorTitle")}</h3>
              <p className="mt-1 text-sm text-txt-3">{t("session.comparisonPage.selectorSubtitle")}</p>
            </div>
          </div>

          <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <SessionPicker
              label={t("session.comparisonPage.termA")}
              sessions={sessions}
              value={sessionA}
              onChange={setSessionA}
              excludeId={sessionB}
              colorClass="text-primary-300"
              className="sm:flex-3 min-w-0"
            />

            <div className="flex justify-center sm:items-end sm:pb-1.5">
              <div className="tapiz-icon-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                <Compare size={13} />
              </div>
            </div>

            <SessionPicker
              label={t("session.comparisonPage.termB")}
              sessions={sessions}
              value={sessionB}
              onChange={setSessionB}
              excludeId={sessionA}
              colorClass="text-signal-400"
              className="sm:flex-3 min-w-0"
            />
          </div>

          {bothSelected && sessionAMeta && sessionBMeta && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <span className="rounded-md border border-primary-300/30 bg-primary-300/10 px-2.5 py-1 text-xs font-medium text-primary-300">
                A: #{sessionAMeta.sessionNumber} - {t(`attendance:sessionTypes.${sessionAMeta.sessionType}`, { defaultValue: sessionAMeta.sessionType })}
              </span>
              <span className="text-xs font-bold text-txt-4">vs</span>
              <span className="rounded-md border border-signal-400/30 bg-signal-400/10 px-2.5 py-1 text-xs font-medium text-signal-400">
                B: #{sessionBMeta.sessionNumber} - {t(`attendance:sessionTypes.${sessionBMeta.sessionType}`, { defaultValue: sessionBMeta.sessionType })}
              </span>
            </div>
          )}
        </Surface>

        {!bothSelected && (
          <Surface padding="none" className="overflow-hidden">
            <EmptyState glyph="attendance"
              icon={<Compare size={38} className="text-txt-3" />}
              title={t("session.comparisonPage.emptyTitle")}
              description={t("session.comparisonPage.emptyBody")}
              size="large"
              surface={false}
            />
          </Surface>
        )}

        {bothSelected && isLoading && <ComparisonResultSkeleton />}

        {bothSelected && !isLoading && matrix && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiCard label={t("session.comparisonPage.kpiBoth")}    value={counts["both"]}    color="text-good"   />
              <KpiCard label={t("session.comparisonPage.kpiOnlyA")}   value={counts["only-a"]}  color="text-primary-300"  />
              <KpiCard label={t("session.comparisonPage.kpiOnlyB")}   value={counts["only-b"]}  color="text-signal-400" />
              <KpiCard label={t("session.comparisonPage.kpiNeither")} value={counts["neither"]} color="text-warn" />
            </div>

            <Surface padding="md">
              <SegmentedTabs
                activeId={activeGroup}
                onChange={(id) => handleGroupChange(id as CompareGroup)}
                className="mb-4 grid grid-cols-2 sm:flex"
                buttonClassName="justify-center sm:flex-1"
                items={TAB_CONFIG.map((tab) => ({
                  id: tab.id,
                  label: (
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate">{t(tab.labelKey)}</span>
                      <Tooltip text={t(tab.tooltipKey)} position="top" width="max-w-[220px]">
                        <Info size={12} className="shrink-0 opacity-50" />
                      </Tooltip>
                    </span>
                  ),
                  badge: counts[tab.id],
                }))}
              />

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
            </Surface>
          </div>
        )}
          </>
        )}
      </div>
      </PlanGate>
  );
}
