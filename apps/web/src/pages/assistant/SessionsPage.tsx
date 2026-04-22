// Assistant page listing all sessions for a subject with filter, search, and attendance modal.
import { useEffect, useReducer, useMemo, useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { sessionService } from "../../services/sessionService";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { Session } from "../../models/sessions/Session";
import { Calendar } from "../../components/icons";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { useSubjectStudents } from "../../hooks/useQueries";
import { SearchInput } from "../../components/shared/SearchInput";
import { SessionType } from "../../constants/SessionTypes";
import { normalise } from "../../utils/search";
import { AttendanceModal } from "../../components/sessions/AttendanceModal";
import { TypeFilterBar } from "../../components/sessions/TypeFilterBar";
import { SessionsDesktopTable } from "../../components/sessions/desktop/SessionsDesktopTable";
import { DataState, DataAction } from "../../types/dataStateTypes";
import { Pagination } from "../../components/shared/Pagination";
import { ConfirmDialog } from "../../components/ui/modals/ConfirmDialog";
import { Toast } from "../../components/ui/feedback/Toast";
import { useToast } from "../../hooks/useToast";
import { qk } from "../../hooks/queryKeys";
import { Trash } from "../../components/icons/ActionIcons";
import { SessionsMobileCards } from "../../components/sessions/mobile/SessionMobileCard";

const SESSIONS_PER_PAGE = 10;

const initialState: DataState = { loading: false, sessions: [], pageSearch: "" };

function reducer(state: DataState, action: DataAction): DataState {
  switch (action.type) {
    case "FETCH_START":   return { ...state, loading: true,  sessions: [], pageSearch: "" };
    case "FETCH_SUCCESS": return { ...state, loading: false, sessions: action.payload };
    case "FETCH_ERROR":   return { ...state, loading: false, sessions: [] };
    case "SET_PAGE_SEARCH": return { ...state, pageSearch: action.payload };
    default: return state;
  }
}

export default function SessionsPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [dataState, dispatch]             = useReducer(reducer, initialState);
  const [modalSession, setModalSession]   = useState<Session | null>(null);
  const [typeFilter, setTypeFilter]       = useState<SessionType | null>(null);
  const [sessionsPage, setSessionsPage]   = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId]       = useState<number | null>(null);
  const { toast, showToast }              = useToast();
  const queryClient                       = useQueryClient();

  const { data: enrolledRaw = [] } = useSubjectStudents(subjectId);
  const allStudents = enrolledRaw.map((ss) => ss.student);

  // Fetch sessions when subject changes
  useEffect(() => {
    if (!subjectId) return;
    dispatch({ type: "FETCH_START" });
    sessionService.getAll(subjectId)
      .then((r) => dispatch({ type: "FETCH_SUCCESS", payload: r.data }))
      .catch(() => dispatch({ type: "FETCH_ERROR" }));
  }, [subjectId]);

  const effectiveFilter = subjectId ? typeFilter : null;

  const availableTypes = useMemo(
    () => new Set(dataState.sessions.map((s) => s.sessionType as SessionType)),
    [dataState.sessions],
  );

  const filteredSessions = useMemo(() => {
    let r = effectiveFilter
      ? dataState.sessions.filter((s) => s.sessionType === effectiveFilter)
      : dataState.sessions;
    if (dataState.pageSearch) {
      const q = normalise(dataState.pageSearch);
      r = r.filter((s) =>
        normalise(String(s.sessionNumber)).includes(q) || normalise(s.sessionType).includes(q),
      );
    }
    return r;
  }, [dataState.sessions, effectiveFilter, dataState.pageSearch]);

  const totalPages       = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const paginatedSessions = filteredSessions.slice(
    (sessionsPage - 1) * SESSIONS_PER_PAGE,
    sessionsPage * SESSIONS_PER_PAGE,
  );

  const handleTypeFilter = (t: SessionType | null) => { setTypeFilter(t); setSessionsPage(1); };
  const handleSearch     = (v: string) => { dispatch({ type: "SET_PAGE_SEARCH", payload: v }); setSessionsPage(1); };
  const openModal        = useCallback((s: Session) => setModalSession(s), []);
  const closeModal       = useCallback(() => setModalSession(null), []);

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteId || !subjectId) return;
    setDeletingId(confirmDeleteId);
    try {
      await sessionService.delete(confirmDeleteId);
      dispatch({ type: "FETCH_SUCCESS", payload: dataState.sessions.filter((s) => s.id !== confirmDeleteId) });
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
    : effectiveFilter || dataState.pageSearch
      ? `${filteredSessions.length} / ${dataState.sessions.length} termina`
      : `${dataState.sessions.length} termina`;

  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      {confirmDeleteId && (
        <ConfirmDialog
          title="Brisanje termina"
          description={
            <>Ova akcija će trajno obrisati termin i{" "}
              <span className="font-semibold text-gray-700">sva evidentirana prisustva</span>{" "}
              za njega. Radnja se ne može poništiti.</>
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
            <SubjectSelector
              value={subjectId}
              onChange={(id) => { setSubjectId(id); setSessionsPage(1); }}
              role="assistant"
            />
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
              <TypeFilterBar active={effectiveFilter} available={availableTypes} onChange={handleTypeFilter} />
              <div className="sm:ml-auto sm:w-56 w-full shrink-0">
                <SearchInput value={dataState.pageSearch} onChange={handleSearch} placeholder="Pretražite termin..." />
              </div>
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState
                message={dataState.pageSearch
                  ? `Nema termina za "${dataState.pageSearch}".`
                  : `Nema termina tipa "${effectiveFilter}".`}
              />
            ) : (
              <div className="animate-fade-in-up">
                <SessionsDesktopTable
                  sessions={paginatedSessions}
                  deletingId={deletingId}
                  onOpen={openModal}
                  onDelete={setConfirmDeleteId}
                />
                <SessionsMobileCards
                  sessions={paginatedSessions}
                  deletingId={deletingId}
                  onOpen={openModal}
                  onDelete={setConfirmDeleteId}
                />
                <Pagination
                  page={sessionsPage}
                  totalPages={totalPages}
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
