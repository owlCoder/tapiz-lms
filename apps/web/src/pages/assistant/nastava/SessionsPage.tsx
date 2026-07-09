// Assistant page listing all sessions for a subject with filter, search, and attendance modal.
import { useMemo, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
import { Session } from "../../../shared/models/Session";
import { Calendar, Info } from "@tapizlabs/ui";
import { AssistantSubjectPicker } from "../../../shared/components/shared/AssistantSubjectPicker";
import { useMySubjects, useSubjectStudents } from "../../../features/subjects";
import { usePlan } from "../../../features/plan";
import { qk } from "../../../shared/queryKeys";
import { SessionType } from "../../../constants/SessionTypes";
import { AttendanceModal } from "../../../features/attendance";
import { TypeFilterBar } from "../../../features/attendance";
import { SessionsDesktopTable } from "../../../features/attendance";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { ConfirmDialog } from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { ActionMenu, Gear } from "@tapizlabs/ui";
import { Pdf, RefreshCw, Trash } from "@tapizlabs/ui";
import { SessionsMobileCards } from "../../../features/attendance";
import { useDeleteSession, useSessions } from "../../../features/attendance";
import { useQueryClient } from "@tanstack/react-query";
import { usePdfExport } from "../../../features/analytics";
import { SkeletonTable, Skeleton } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";

const FREE_PLAN_SUBJECT_LIMIT = 2;
const SESSIONS_PER_PAGE = 10;

export default function SessionsPage() {
  const { t } = useTranslation("attendance");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [modalSession, setModalSession] = useState<Session | null>(null);
  const [typeFilter, setTypeFilter] = useState<SessionType | null>(null);
  const [sessionsPage, setSessionsPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const { showToast } = useToast();
  const { isStarter } = usePlan();

  const { data: rawSubjects = [], isLoading: subjectsLoading } = useMySubjects();
  const sorted = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const subjects = isStarter ? sorted.slice(0, FREE_PLAN_SUBJECT_LIMIT) : sorted;

  const resolvedId = subjectId ?? subjects[0]?.id ?? null;
  const resolvedSubject = subjects.find(s => s.id === resolvedId) ?? null;

  const { data: sessions = [], isLoading: sessionsLoading, isFetching } = useSessions(resolvedId);
  const isLoading = subjectsLoading || sessionsLoading;

  const { data: enrolledRaw = [] } = useSubjectStudents(resolvedId);
  const allStudents = enrolledRaw.map((ss) => ss.student);

  const deleteMutation = useDeleteSession(resolvedId);
  const effectiveFilter = resolvedId ? typeFilter : null;

  const availableTypes = useMemo(
    () => new Set(sessions.map((s) => s.sessionType as SessionType)),
    [sessions],
  );

  const filteredSessions = useMemo(() => {
    return effectiveFilter
      ? sessions.filter((s) => s.sessionType === effectiveFilter)
      : sessions;
  }, [sessions, effectiveFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const paginatedSessions = filteredSessions.slice(
    (sessionsPage - 1) * SESSIONS_PER_PAGE,
    sessionsPage * SESSIONS_PER_PAGE,
  );

  const handleTypeFilter = (type: SessionType | null) => { setTypeFilter(type); setSessionsPage(1); };
  const openModal = useCallback((s: Session) => setModalSession(s), []);
  const closeModal = useCallback(() => setModalSession(null), []);

  const handleSelectSubject = (id: number) => { setSubjectId(id); setSessionsPage(1); setTypeFilter(null); };

  const handleDeleteConfirm = () => {
    if (!confirmDeleteId) return;
    deleteMutation.mutate(confirmDeleteId, {
      onSuccess: () => showToast(t("sessions.toasts.deleted"), true),
      onError: () => showToast(t("sessions.toasts.deleteError"), false),
      onSettled: () => setConfirmDeleteId(null),
    });
  };

  const subtitle = isLoading
    ? ""
    : effectiveFilter
      ? t("sessions.page.subtitle", { filtered: filteredSessions.length, total: sessions.length })
      : t("sessions.page.subtitleAll", { total: sessions.length });

  const queryClient = useQueryClient();
  const { exportSessions } = usePdfExport();

  const handleExportPdf = async () => {
    if (!resolvedId || sessions.length === 0) return;
    try {
      await exportSessions(
        sessions.map((s) => ({
          id: s.id,
          sessionNumber: s.sessionNumber,
          sessionType: s.sessionType,
          date: s.createdAt,
        })),
        resolvedSubject?.name ?? "",
      );
    } catch {
      showToast(t("sessions.toasts.pdfError"), false);
    }
  };

  return (
    <Layout wide>
      {confirmDeleteId && (
        <ConfirmDialog
          title={t("sessions.confirm.deleteTitle")}
          description={t("sessions.confirm.deleteDesc")}
          confirmLabel={t("sessions.page.deleteConfirmLabel")}
          danger
          loading={deleteMutation.isPending}
          icon={<Trash size={20} className="text-red-500" />}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {modalSession && resolvedId && (
        <AttendanceModal
          session={modalSession}
          subjectId={resolvedId}
          enrolledStudents={allStudents}
          onClose={closeModal}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Calendar size={18} className="text-primary-600 mt-1" />}
          title={t("sessions.page.title")}
          subtitle={subtitle}
        />

        <InfoBanner text={t("sessions.page.info")} />

        {/* Subject tabs + actions in same row */}
        {subjectsLoading ? (
          <div className="flex gap-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-40" />)}
          </div>
        ) : subjects.length === 0 ? (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message={t("sessions.page.selectSubject")} />
        ) : (
          <AssistantSubjectPicker subjects={subjects} selectedId={resolvedId} onSelect={handleSelectSubject} />
        )}

        {isLoading ? (
          <SkeletonTable rows={5} cols={4} />
        ) : !resolvedId ? (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message={t("sessions.page.selectSubject")} />
        ) : sessions.length === 0 ? (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message={t("sessions.page.empty")} />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TypeFilterBar active={effectiveFilter} available={availableTypes} onChange={handleTypeFilter} />
              <ActionMenu
                label={t("attendanceTable.colActions")}
                icon={<Gear size={13} />}
                buttonVariant="secondary"
                buttonSize="sm"
                buttonClassName="h-9 rounded-lg px-4 text-sm whitespace-nowrap"
                menuStyle={{ minWidth: "13rem" }}
                items={[
                  {
                    key: "pdf",
                    label: t("sessions.page.exportPdf"),
                    icon: <Pdf size={14} />,
                    disabled: !resolvedId || sessions.length === 0,
                    onSelect: handleExportPdf,
                  },
                  {
                    key: "refresh",
                    label: t("sessions.page.refresh"),
                    icon: <RefreshCw size={14} />,
                    disabled: !resolvedId,
                    loading: isFetching,
                    onSelect: () => resolvedId && queryClient.invalidateQueries({ queryKey: qk.sessions(resolvedId) }),
                  },
                ]}
              />
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState icon={<Info size={24} className="text-primary-700" />}
                message={t("sessions.page.emptyType", { type: effectiveFilter })}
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
