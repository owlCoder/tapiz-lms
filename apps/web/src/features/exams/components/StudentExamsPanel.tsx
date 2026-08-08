import { useMemo, useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { ApiErrorBody } from "@tapizlabs/sdk/contracts";
import type { StudentExamTerm } from "@tapizlabs/sdk/exams";
import { Button, ConfirmDialog, EmptyState } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { formatDateTime } from "../../../utils/date";
import { useMyExamTerms, useRegisterExam, useUnregisterExam } from "../hooks/useExams";
import { Pagination } from "../../../shared/components/shared/Pagination";

const PAGE_SIZE = 5;

interface ApiErrorLike {
  response?: { data?: ApiErrorBody };
}

function readErrorCode(error: unknown): string | undefined {
  if (error && typeof error === "object" && "response" in error) {
    return (error as ApiErrorLike).response?.data?.code;
  }
  return undefined;
}

interface StudentExamsPanelProps {
  /** When set, only terms of this subject are shown (dashboard per-subject tab). */
  subjectId?: number;
  initialTermId?: number;
}

export function StudentExamsPanel({ subjectId, initialTermId }: StudentExamsPanelProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: allTerms = [], isLoading } = useMyExamTerms();
  const { mutate: register, isPending: registering } = useRegisterExam();
  const { mutate: unregister, isPending: unregistering } = useUnregisterExam();
  const [confirmUnregister, setConfirmUnregister] = useState<StudentExamTerm | null>(null);
  const [registeringId, setRegisteringId] = useState<number | null>(null);
  const [conflictTerm, setConflictTerm] = useState<StudentExamTerm | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [requestedPage, setRequestedPage] = useState(1);

  const terms = useMemo(
    () => (subjectId ? allTerms.filter((term) => term.subjectId === subjectId) : allTerms),
    [allTerms, subjectId],
  );

  const handleRegister = (term: StudentExamTerm, confirmConflict = false) => {
    // One mutation backs every term's button; without the id, registering for one exam would
    // show a spinner on all of them.
    setRegisteringId(term.id);
    register(
      { termId: term.id, confirmConflict },
      {
        onSettled: () => setRegisteringId(null),
        onSuccess: () => {
          showToast(t("exams.student.registerSuccess"), true);
          setConflictTerm(null);
        },
        onError: (err) => {
          if (readErrorCode(err) === "EXAM_TIME_CONFLICT") {
            setConflictMessage(resolveApiError(err));
            setConflictTerm(term);
            return;
          }
          showToast(resolveApiError(err, t("exams.student.registerError")), false);
        },
      },
    );
  };

  const handleRegisterAnyway = () => {
    if (!conflictTerm) return;
    handleRegister(conflictTerm, true);
  };

  const handleUnregisterConfirm = () => {
    if (!confirmUnregister) return;
    unregister(confirmUnregister.id, {
      onSuccess: () => {
        showToast(t("exams.student.unregisterSuccess"), true);
        setConfirmUnregister(null);
      },
      onError: (err) => {
        showToast(resolveApiError(err, t("exams.student.unregisterError")), false);
        setConfirmUnregister(null);
      },
    });
  };

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (terms.length === 0) {
    return <EmptyState glyph="schedule" icon={<Icon.Calendar size={22} />} message={t("exams.student.empty")} />;
  }

  const totalPages = Math.ceil(terms.length / PAGE_SIZE);
  const targetIndex = initialTermId ? terms.findIndex((term) => term.id === initialTermId) : -1;
  const targetPage = targetIndex >= 0 ? Math.floor(targetIndex / PAGE_SIZE) + 1 : requestedPage;
  const page = Math.min(targetPage, totalPages);
  const pagedTerms = terms.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-3">
      {pagedTerms.map((term) => {
        const deadline = term.registrationDeadline ?? term.examAt;
        const registrationOpen = new Date(deadline) > new Date();
        const isFull = term.maxSeats != null && term.registeredCount >= term.maxSeats && !term.isRegistered;

        return (
          <article id={term.id === initialTermId ? `notification-exam-${term.id}` : undefined} key={term.id} className={`rounded-2xl border border-border/60 bg-ink-200/90 p-4 shadow-sm transition-[border-color,box-shadow,transform] duration-200 [contain-intrinsic-size:auto_128px] [content-visibility:auto] hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-md ${term.id === initialTermId ? "ring-2 ring-primary-300/50" : ""}`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
                <Icon.Calendar size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-txt-1">
                  {term.name}
                  {!subjectId && <span className="font-normal text-txt-3"> · {term.subjectName}</span>}
                </p>
                <p className="text-xs text-txt-3">
                  {formatDateTime(term.examAt)}
                  {term.location ? ` · ${term.location}` : ""}
                </p>
                <p className="text-xs text-txt-4">
                  {t("exams.card.deadline")}: {formatDateTime(deadline)}
                  {term.maxSeats != null && ` · ${t("exams.card.registered", { count: term.registeredCount })} / ${term.maxSeats}`}
                </p>
                {term.isRegistered && term.assignedSlotAt && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-primary-300">
                    <Icon.Clock size={12} />
                    {t("exams.student.yourSlot")}: {formatDateTime(term.assignedSlotAt)}
                  </p>
                )}
              </div>
              <div className="shrink-0">
                {term.isRegistered ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-ink-400 px-2 py-0.5 text-xs font-semibold text-primary-300">
                      <Icon.Check size={12} /> {t("exams.student.registered")}
                    </span>
                    {registrationOpen && (
                      <Button variant="secondary" size="sm" icon={<Icon.X size={13} />} loading={unregistering} onClick={() => setConfirmUnregister(term)}>
                        {t("exams.student.unregister")}
                      </Button>
                    )}
                  </div>
                ) : registrationOpen ? (
                  <Button variant="primary" size="sm" icon={!isFull ? <Icon.Check size={13} /> : undefined} loading={registering && registeringId === term.id} disabled={isFull} onClick={() => handleRegister(term)}>
                    {isFull ? t("exams.student.full") : t("exams.student.register")}
                  </Button>
                ) : (
                  <span className="rounded-full bg-ink-400 px-2 py-0.5 text-xs font-semibold text-txt-4">
                    {t("exams.card.closed")}
                  </span>
                )}
              </div>
            </div>
            {term.notes ? <p className="mt-3 rounded-xl bg-ink-300/45 px-3 py-2 text-xs leading-relaxed text-txt-3">{term.notes}</p> : null}
          </article>
        );
      })}

      {totalPages > 1 ? (
        <Pagination page={page} totalPages={totalPages} totalItems={terms.length} pageSize={PAGE_SIZE} onChange={setRequestedPage} />
      ) : null}

      {confirmUnregister && (
        <ConfirmDialog
          title={t("exams.student.unregisterTitle")}
          description={t("exams.student.unregisterDesc", { name: confirmUnregister.name })}
          confirmLabel={t("exams.student.unregister")}
          danger
          icon={<Icon.X size={16} />}
          loading={unregistering}
          onConfirm={handleUnregisterConfirm}
          onCancel={() => setConfirmUnregister(null)}
        />
      )}

      {conflictTerm && (
        <ConfirmDialog
          title={t("exams.student.conflictTitle")}
          description={conflictMessage ?? ""}
          confirmLabel={t("exams.student.registerAnyway")}
          icon={<Icon.Clock size={16} />}
          loading={registering}
          onConfirm={handleRegisterAnyway}
          onCancel={() => setConflictTerm(null)}
        />
      )}
    </div>
  );
}
