// Assistant page listing all sessions for a subject with filter, search, and attendance modal.
import { useMemo, useCallback, useState } from "react";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { Session } from "../../../shared/models/Session";
import { Calendar, Info } from "../../../shared/components/icons";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { useSubjectStudents } from "../../../features/subjects/hooks/useSubjectQueries";
import { qk } from "../../../shared/queryKeys";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { SessionType } from "../../../constants/SessionTypes";
import { normalise } from "../../../utils/search";
import { AttendanceModal } from "../../../features/attendance/components/sessions/AttendanceModal";
import { TypeFilterBar } from "../../../features/attendance/components/sessions/TypeFilterBar";
import { SessionsDesktopTable } from "../../../features/attendance/components/sessions/desktop/SessionsDesktopTable";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { useToast } from "../../../shared/hooks/useToast";
import { Pdf, Refresh, Trash } from "../../../shared/components/icons/ActionIcons";
import { SessionsMobileCards } from "../../../features/attendance/components/sessions/mobile/SessionMobileCard";
import { useDeleteSession, useSessions } from "../../../features/attendance/hooks/useSessionQueries";
import { Button } from "../../../shared/components/ui/forms/Button";
import { useQueryClient } from "@tanstack/react-query";
import { usePdfExport } from "../../../features/analytics/hooks/usePdfExport";
import { Subject } from "../../../shared/models/Subject";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";

const SESSIONS_PER_PAGE = 10;

export default function SessionsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [modalSession, setModalSession] = useState<Session | null>(null);
  const [typeFilter, setTypeFilter] = useState<SessionType | null>(null);
  const [sessionsPage, setSessionsPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [pageSearch, setPageSearch] = useState("");
  const { toast, showToast } = useToast();

  const { data: sessions = [], isLoading, isFetching } = useSessions(subjectId); const { data: enrolledRaw = [] } = useSubjectStudents(subjectId);
  const allStudents = enrolledRaw.map((ss) => ss.student);
  const [subjectName, setSubjectName] = useState<string>("");

  const deleteMutation = useDeleteSession(subjectId);

  const effectiveFilter = subjectId ? typeFilter : null;

  const availableTypes = useMemo(
    () => new Set(sessions.map((s) => s.sessionType as SessionType)),
    [sessions],
  );

  const filteredSessions = useMemo(() => {
    let r = effectiveFilter
      ? sessions.filter((s) => s.sessionType === effectiveFilter)
      : sessions;
    if (pageSearch) {
      const q = normalise(pageSearch);
      r = r.filter((s) =>
        normalise(String(s.sessionNumber)).includes(q) || normalise(s.sessionType).includes(q),
      );
    }
    return r;
  }, [sessions, effectiveFilter, pageSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const paginatedSessions = filteredSessions.slice(
    (sessionsPage - 1) * SESSIONS_PER_PAGE,
    sessionsPage * SESSIONS_PER_PAGE,
  );

  const handleTypeFilter = (t: SessionType | null) => { setTypeFilter(t); setSessionsPage(1); };
  const handleSearch = (v: string) => { setPageSearch(v); setSessionsPage(1); };
  const openModal = useCallback((s: Session) => setModalSession(s), []);
  const closeModal = useCallback(() => setModalSession(null), []);

  const handleDeleteConfirm = () => {
    if (!confirmDeleteId) return;
    deleteMutation.mutate(confirmDeleteId, {
      onSuccess: () => showToast("Termin je uspešno obrisan", true),
      onError: () => showToast("Greška pri brisanju termina", false),
      onSettled: () => setConfirmDeleteId(null),
    });
  };

  const subtitle = isLoading
    ? ""
    : effectiveFilter || pageSearch
      ? `${filteredSessions.length} / ${sessions.length} termina`
      : `${sessions.length} termina`;


  const queryClient = useQueryClient();

  const { exportSessions } = usePdfExport();

  const handleExportPdf = async () => {
    if (!subjectId || sessions.length === 0) return;
    try {
      await exportSessions(
        sessions.map((s) => ({
          id: s.id,
          sessionNumber: s.sessionNumber,
          sessionType: s.sessionType,
          date: s.createdAt,
        })),
        subjectName,
      );
    } catch {
      showToast("Greška pri generisanju PDF-a", false);
    }
  };

  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      {confirmDeleteId && (
        <ConfirmDialog
          title="Brisanje termina"
          description={
            <>Ova akcija ce trajno obrisati termin i{" "}
              <span className="font-semibold text-gray-700">sva evidentirana prisustva</span>{" "}
              za njega. Radnja se ne može poništiti.</>
          }
          confirmLabel="Brisanje"
          danger
          loading={deleteMutation.isPending}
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
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={handleExportPdf}
                  disabled={!subjectId || sessions.length === 0}
                  icon={<Pdf size={15} />}
                  className="flex-1 sm:flex-initial"
                >
                  Izvoz&nbsp;u&nbsp;PDF
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => queryClient.invalidateQueries({ queryKey: qk.sessions(subjectId!) })}
                  loading={isFetching}
                  disabled={!subjectId}
                  icon={<Refresh size={15} />}
                  className="flex-1 sm:flex-initial"
                >
                  Osvežavanje&nbsp;liste
                </Button>
              </div>
              <SubjectSelector
                value={subjectId}
                onChange={(id) => { setSubjectId(id); setSessionsPage(1); }}
                onSubjectChange={(subject: Subject) => setSubjectName(subject.name)}
                role="assistant"
                className="sm:w-90"
              />
            </div>
          }
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Lista svih termina za izabrani predmet sa mogucnošcu pregleda evidentiranih studenata po terminu, rucnog
            unosa prisustva, brisanja termina i PDF izvoza.
          </p>
        </div>

        {isLoading ? (
          <SkeletonTable rows={5} cols={4} />
        ) : !subjectId ? (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Odaberite predmet" />
        ) : sessions.length === 0 ? (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Nema kreiranih termina za ovaj predmet." />
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <TypeFilterBar active={effectiveFilter} available={availableTypes} onChange={handleTypeFilter} />
              <div className="sm:ml-auto sm:w-56 w-full shrink-0">
                <SearchInput value={pageSearch} onChange={handleSearch} placeholder="Pretražite termin..." />
              </div>
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState icon={<Info size={24} className="text-primary-700" />}
                message={pageSearch
                  ? `Nema termina za "${pageSearch}".`
                  : `Nema termina tipa "${effectiveFilter}".`}
              />
            ) : (
              <div className="animate-fade-in-up">
                <SessionsDesktopTable
                  sessions={paginatedSessions}
                  deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
                  onOpen={openModal}
                  onDelete={setConfirmDeleteId}
                />
                <SessionsMobileCards
                  sessions={paginatedSessions}
                  deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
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