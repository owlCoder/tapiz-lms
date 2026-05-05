import { useState, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { KpiCard } from "../../components/analytics/cards/KpiCard";
import { useSessions } from "../../hooks/sessions/useSessionQueries";
import { useAttendanceMatrix } from "../../hooks/attendance/useAttendanceQueries";
import type { AttendanceMatrixRow } from "../../models/attendance/AttendanceStats";
import { UserInitialsAvatar } from "../../components/layout/avatar/UserInitialsAvatar";
import { ChevronDown, Compare, Info } from "../../components/icons";
import { NoStudentsState } from "../../components/shared/NoStudentsState";
import { SearchInput } from "../../components/shared/SearchInput";
import { Tooltip } from "../../components/ui/Tooltip";

type CompareGroup = "both" | "only-a" | "only-b" | "neither";

const TAB_CONFIG = [
  {
    id: "both" as CompareGroup,
    label: "Oba termina",
    badgeActive: "bg-emerald-100 text-emerald-700",
    tooltip: "Studenti koji su prisustvovali i terminu A i terminu B",
  },
  {
    id: "only-a" as CompareGroup,
    label: "Samo A",
    badgeActive: "bg-primary-100 text-primary-700",
    tooltip: "Studenti koji su bili na terminu A, ali nisu prisustvovali terminu B",
  },
  {
    id: "only-b" as CompareGroup,
    label: "Samo B",
    badgeActive: "bg-amber-100 text-amber-700",
    tooltip: "Studenti koji su bili na terminu B, ali nisu prisustvovali terminu A",
  },
  {
    id: "neither" as CompareGroup,
    label: "Ni jedan",
    badgeActive: "bg-red-100 text-red-600",
    tooltip: "Studenti koji nisu prisustvovali ni terminu A ni terminu B",
  },
] as const;

// sessionA/sessionB hold session IDs (not sessionNumbers); matrix is keyed by session ID
function SessionPicker({ label, sessions, value, onChange, excludeId, colorClass = "text-gray-500", className = "min-w-0" }: {
  label: string;
  sessions: Array<{ id: number; sessionNumber: number; sessionType: string }>;
  value: number | null;
  onChange: (sessionId: number) => void;
  excludeId: number | null;
  colorClass?: string;
  className?: string;
}) {
  const available = [...sessions]
    .filter((s) => s.id !== excludeId)
    .sort((a, b) => a.sessionNumber - b.sessionNumber);

  return (
    <div className={className}>
      <label className={`block text-xs font-semibold mb-1.5 ${colorClass}`}>{label}</label>
      <div className="relative">
        <select
          className="input-field text-sm w-full appearance-none pr-8"
          value={value ?? ""}
          onChange={(e) => {
            const n = parseInt(e.target.value);
            if (!isNaN(n)) onChange(n);
          }}
        >
          <option value="">— Odaberite termin —</option>
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              #{s.sessionNumber} — {s.sessionType}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card text-center py-5 animate-pulse space-y-2">
            <div className="h-8 bg-gray-200 rounded w-12 mx-auto" />
            <div className="h-3 bg-gray-100 rounded w-20 mx-auto" />
            <div className="h-2.5 bg-gray-100 rounded w-24 mx-auto" />
          </div>
        ))}
      </div>
      <div className="card space-y-3">
        <div className="h-9 bg-gray-100 rounded-xl animate-pulse" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 p-2.5 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 bg-gray-200 rounded w-36" />
              <div className="h-2.5 bg-gray-100 rounded w-20" />
            </div>
            <div className="h-3 bg-gray-100 rounded w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

function StudentRow({ row, delay }: { row: AttendanceMatrixRow; delay: number }) {
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-gray-50 transition-all"
      style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${delay}ms` }}
    >
      <UserInitialsAvatar firstName={row.firstName} lastName={row.lastName} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-800">{row.firstName} {row.lastName}</p>
        <span className="text-xs font-mono text-primary-700">
          {row.smer} {row.indexNumber}/{row.enrollmentYear}
        </span>
      </div>
      <span className="text-xs text-gray-400 shrink-0 tabular-nums">{row.totalCount} pris.</span>
    </div>
  );
}

export default function SessionComparisonPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [sessionA, setSessionA] = useState<number | null>(null);
  const [sessionB, setSessionB] = useState<number | null>(null);
  const [activeGroup, setActiveGroup] = useState<CompareGroup>("both");
  const [search, setSearch] = useState("");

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
          title="Poređenje termina"
          subtitle="Uporedite prisustvo studenata između dva termina"
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Presek prisustva između dva odabrana termina — koji studenti su bili na oba, samo na jednom ili ni na jednom.
            Korisno za otkrivanje neravnomernog pohađanja nastave.
          </p>
        </div>

        {/* Selector card */}
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary-50 shrink-0">
              <Compare size={16} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Odaberite predmet i termine</h3>
              <p className="text-xs text-gray-400 mt-0.5">Studenti će biti grupisani prema prisustvu u odabranim terminima</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="sm:flex-4 min-w-0">
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Predmet</label>
              <SubjectSelector
                role="assistant"
                value={subjectId}
                onChange={(id) => { setSubjectId(id); setSessionA(null); setSessionB(null); }}
              />
            </div>

            <div className="hidden sm:block w-px self-stretch bg-gray-100 my-0.5" />

            <SessionPicker
              label="Termin A"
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
              label="Termin B"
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
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm">
            <EmptyState
              icon={<Compare size={38} className="text-primary-300" />}
              message="Odaberite predmet i dva termina da biste vidjeli poređenje"
            />
          </div>
        )}

        {bothSelected && isLoading && <ResultSkeleton />}

        {bothSelected && !isLoading && matrix && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiCard label="Oba termina"    value={counts["both"]}    color="text-emerald-600" delay={0}   />
              <KpiCard label="Samo termin A"  value={counts["only-a"]}  color="text-primary-700" delay={60}  />
              <KpiCard label="Samo termin B"  value={counts["only-b"]}  color="text-amber-600"   delay={120} />
              <KpiCard label="Ni jedan termin" value={counts["neither"]} color="text-red-500"     delay={180} />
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
                    <span className="truncate">{tab.label}</span>
                    <span className={`shrink-0 text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                      activeGroup === tab.id ? tab.badgeActive : "bg-gray-200 text-gray-500"
                    }`}>
                      {counts[tab.id]}
                    </span>
                    <Tooltip text={tab.tooltip} position="top" width="max-w-[220px]">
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
                  placeholder="Pretraži studente..."
                />
              </div>

              {activeList.length === 0 ? (
                <NoStudentsState message={search ? "Nema rezultata za unijetu pretragu" : "Nema studenata u ovoj grupi"} />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5">
                  {activeList.map((row, i) => (
                    <StudentRow key={row.studentId} row={row} delay={i * 20} />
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
