import { useEffect, useReducer, useMemo, useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { StatusBadge } from "../../components/ui/feedback/StatusBadge";
import { sessionService } from "../../services/sessionService";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { Session } from "../../models/sessions/Session";
import { Calendar, Users } from "../../components/icons";
import { Trash } from "../../components/icons/ActionIcons";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { useStudents } from "../../hooks/useQueries";
import { SearchInput } from "../../components/shared/SearchInput";
import { SessionType } from "../../constants/SessionTypes";
import { normalise } from "../../utils/search";
import { AttendanceModal } from "../../components/sessions/AttendanceModal";
import { TypeBadge } from "../../components/sessions/TypeBadge";
import { TypeFilterBar } from "../../components/sessions/TypeFilterBar";
import { DataState, DataAction } from "../../types/dataStateTypes";
import { Pagination } from "../../components/shared/Pagination";
import { ConfirmDialog } from "../../components/ui/modals/ConfirmDialog";
import { Toast } from "../../components/ui/feedback/Toast";
import { useToast } from "../../hooks/useToast";
import { qk } from "../../hooks/queryKeys";

const SESSIONS_PER_PAGE = 10;

const initialDataState: DataState = {
  loading: false,
  sessions: [],
  pageSearch: "",
};

function dataReducer(state: DataState, action: DataAction): DataState {
  switch (action.type) {
    case "FETCH_START":
      return { ...state, loading: true, sessions: [], pageSearch: "" };
    case "FETCH_SUCCESS":
      return { ...state, loading: false, sessions: action.payload };
    case "FETCH_ERROR":
      return { ...state, loading: false, sessions: [] };
    case "SET_PAGE_SEARCH":
      return { ...state, pageSearch: action.payload };
    default:
      return state;
  }
}

// ─── Page component ──────────────────────────────────────────────────────────

export default function SessionsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [dataState, dispatch] = useReducer(dataReducer, initialDataState);
  const [modalSession, setModalSession] = useState<Session | null>(null);
  const [typeFilter, setTypeFilter] = useState<SessionType | null>(null);
  const [sessionsPage, setSessionsPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const { toast, showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: studentsPage } = useStudents(1, 200, { enabled: !!subjectId });
  const allStudents = studentsPage?.data ?? [];

  // Fetch sessions when subjectId changes
  useEffect(() => {
    if (!subjectId) return;

    dispatch({ type: "FETCH_START" });

    sessionService
      .getAll(subjectId)
      .then((r) => dispatch({ type: "FETCH_SUCCESS", payload: r.data }))
      .catch(() => dispatch({ type: "FETCH_ERROR" }));
  }, [subjectId]);

  const effectiveTypeFilter = subjectId ? typeFilter : null;

  const availableTypes = useMemo(
    () => new Set(dataState.sessions.map((s) => s.sessionType as SessionType)),
    [dataState.sessions]
  );

  const filteredSessions = useMemo(() => {
    let result = effectiveTypeFilter
      ? dataState.sessions.filter((s) => s.sessionType === effectiveTypeFilter)
      : dataState.sessions;
    if (dataState.pageSearch) {
      const q = normalise(dataState.pageSearch);
      result = result.filter(
        (s) =>
          normalise(String(s.sessionNumber)).includes(q) ||
          normalise(s.sessionType).includes(q)
      );
    }
    return result;
  }, [dataState.sessions, effectiveTypeFilter, dataState.pageSearch]);

  // Reset to page 1 whenever filters change
  const totalSessionPages = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const paginatedSessions = filteredSessions.slice(
    (sessionsPage - 1) * SESSIONS_PER_PAGE,
    sessionsPage * SESSIONS_PER_PAGE
  );

  const handleTypeFilterChange = (t: SessionType | null) => {
    setTypeFilter(t);
    setSessionsPage(1);
  };

  const handlePageSearchChange = (value: string) => {
    dispatch({ type: "SET_PAGE_SEARCH", payload: value });
    setSessionsPage(1);
  };

  const openModal = useCallback((s: Session) => setModalSession(s), []);
  const closeModal = useCallback(() => setModalSession(null), []);

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteId || !subjectId) return;
    setDeletingId(confirmDeleteId);
    try {
      await sessionService.delete(confirmDeleteId);
      dispatch({
        type: "FETCH_SUCCESS",
        payload: dataState.sessions.filter((s) => s.id !== confirmDeleteId),
      });
      // Invalidate analytics so charts and KPIs reflect the deletion
      queryClient.invalidateQueries({ queryKey: qk.attendanceStats(subjectId) });
      queryClient.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId) });
      queryClient.invalidateQueries({ queryKey: qk.attendances(subjectId) });
      showToast("Termin je uspešno obrisan", true);
    } catch {
      showToast("Greška pri brisanju termina", false);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const subtitle = dataState.loading
    ? ""
    : effectiveTypeFilter || dataState.pageSearch
      ? `${filteredSessions.length} / ${dataState.sessions.length} termina`
      : `${dataState.sessions.length} termina`;

  return (
    <Layout>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      {confirmDeleteId && (
        <ConfirmDialog
          title="Brisanje termina"
          description={
            <>
              Ova akcija će trajno obrisati termin i{" "}
              <span className="font-semibold text-gray-700">sva evidentirana prisustva</span>{" "}
              za njega. Radnja se ne može poništiti.
            </>
          }
          confirmLabel="Brisanje"
          danger
          loading={deletingId !== null}
          icon={<Trash size={20} className="text-red-500" />}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {modalSession && subjectId && (
        <AttendanceModal
          session={modalSession}
          subjectId={subjectId}
          enrolledStudents={allStudents}
          onClose={closeModal}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title="Termini"
          subtitle={subtitle}
          action={
            <SubjectSelector value={subjectId} onChange={(id) => { setSubjectId(id); setSessionsPage(1); }} role="assistant" />
          }
        />

        {dataState.loading ? (
          <SkeletonTable rows={5} cols={4} />
        ) : !subjectId ? (
          <EmptyState message="Odaberite predmet" />
        ) : dataState.sessions.length === 0 ? (
          <EmptyState message="Nema kreiranih termina za ovaj predmet." />
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <TypeFilterBar
                active={effectiveTypeFilter}
                available={availableTypes}
                onChange={handleTypeFilterChange}
              />
              <div className="sm:ml-auto sm:w-56 w-full shrink-0">
                <SearchInput
                  value={dataState.pageSearch}
                  onChange={handlePageSearchChange}
                  placeholder="Pretražite termin..."
                />
              </div>
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState
                message={
                  dataState.pageSearch
                    ? `Nema termina za "${dataState.pageSearch}".`
                    : `Nema termina tipa "${effectiveTypeFilter}".`
                }
              />
            ) : (
              <div className="animate-fade-in-up">
                {/* Desktop table */}
                <div className="card overflow-hidden p-0 hidden md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Tip</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ističe</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Kreiran</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Prisustvo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-primary-50">
                        {paginatedSessions.map((s) => {
                          const expired = new Date() > new Date(s.qrExpiresAt);
                          const active = s.isActive && !expired;
                          return (
                            <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                              <td className="px-4 py-3">
                                <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                                  <span className="text-xs font-bold text-primary-700">
                                    Termin&nbsp;{s.sessionNumber}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <TypeBadge type={s.sessionType as SessionType} />
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
                              </td>
                              <td className="px-4 py-3 text-sm">
                                {new Date(s.qrExpiresAt).toLocaleDateString("sr-RS", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "2-digit",
                                })}
                                &nbsp;
                                {new Date(s.qrExpiresAt).toLocaleTimeString("sr-RS", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-400">
                                {new Date(s.createdAt).toLocaleDateString("sr-RS", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                })}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex justify-end">
                                  <div className="flex gap-2 flex-nowrap">
                                    <button
                                      onClick={() => openModal(s)}
                                      className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2 py-1.5 rounded-lg transition-colors whitespace-nowrap"
                                    >
                                      <Users size={13} />
                                      <span className="hidden sm:inline">Pregled prisustva</span>
                                      <span className="sm:hidden">Pregled</span>
                                    </button>
                                    <button
                                      onClick={() => setConfirmDeleteId(s.id)}
                                      disabled={deletingId === s.id}
                                      className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-red-500 hover:bg-red-50 px-2 py-1.5 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap"
                                      title="Obriši termin"
                                    >
                                      <Trash size={13} />
                                      <span>Brisanje</span>
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile cards */}
                <div className="space-y-3 md:hidden">
                  {paginatedSessions.map((s) => {
                    const expired = new Date() > new Date(s.qrExpiresAt);
                    const active = s.isActive && !expired;
                    return (
                      <div key={s.id} className="card p-4 space-y-3" style={{ animation: "var(--animate-fade-in-up)" }}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                              <span className="text-xs font-bold text-primary-700">Termin&nbsp;{s.sessionNumber}</span>
                            </div>
                            <StatusBadge variant={active ? "active" : "inactive"} label={active ? "Aktivan" : "Neaktivan"} />
                          </div>
                          <TypeBadge type={s.sessionType as SessionType} />
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-400">
                          <span>
                            Ističe:{" "}
                            <span className="text-gray-600 font-medium">
                              {new Date(s.qrExpiresAt).toLocaleDateString("sr-RS", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "2-digit",
                              })}{" "}
                              {new Date(s.qrExpiresAt).toLocaleTimeString("sr-RS", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </span>
                          <span>
                            {new Date(s.createdAt).toLocaleDateString("sr-RS", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => openModal(s)}
                            className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 py-2 rounded-xl transition-colors"
                          >
                            <Users size={15} />
                            <span className="hidden xs:inline">Pregled prisustva</span>
                            <span className="xs:hidden">Pregled&nbsp;prisustva</span>
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(s.id)}
                            disabled={deletingId === s.id}
                            className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-xl transition-colors disabled:opacity-40"
                          >
                            <Trash size={15} />
                            <span>Brisanje</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination
                  page={sessionsPage}
                  totalPages={totalSessionPages}
                  onChange={setSessionsPage}
                  totalItems={filteredSessions.length}
                  pageSize={SESSIONS_PER_PAGE}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}