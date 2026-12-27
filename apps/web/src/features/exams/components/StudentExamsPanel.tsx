import { useMemo, useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { ApiErrorBody } from "@tapizlabs/sdk/contracts";
import type { StudentExamTerm } from "@tapizlabs/sdk/exams";
import { Calendar, Clock, ConfirmDialog, EmptyState, Panel, X } from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useMyExamTerms, useRegisterExam, useUnregisterExam } from "../hooks/useExams";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { StudentExamRow } from "./StudentExamRow";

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
    return <EmptyState size="default" icon={<Calendar />} title={t("exams.student.empty")} />;
  }

  const totalPages = Math.ceil(terms.length / PAGE_SIZE);
  const targetIndex = initialTermId ? terms.findIndex((term) => term.id === initialTermId) : -1;
  const targetPage = targetIndex >= 0 ? Math.floor(targetIndex / PAGE_SIZE) + 1 : requestedPage;
  const page = Math.min(targetPage, totalPages);
  const pagedTerms = terms.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <Panel title={t("examsPage.title")} icon={<Calendar size={17} />} count={terms.length}>
        <ul>
          {pagedTerms.map((term) => (
            <StudentExamRow
              key={term.id}
              term={term}
              showSubject={!subjectId}
              highlighted={term.id === initialTermId}
              registering={registering && registeringId === term.id}
              unregistering={unregistering}
              onRegister={() => handleRegister(term)}
              onUnregister={() => setConfirmUnregister(term)}
            />
          ))}
        </ul>
      </Panel>

      {totalPages > 1 ? (
        <Pagination page={page} totalPages={totalPages} totalItems={terms.length} pageSize={PAGE_SIZE} onChange={setRequestedPage} />
      ) : null}

      {confirmUnregister && (
        <ConfirmDialog
          title={t("exams.student.unregisterTitle")}
          description={t("exams.student.unregisterDesc", { name: confirmUnregister.name })}
          confirmLabel={t("exams.student.unregister")}
          danger
          icon={<X size={20} />}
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
          icon={<Clock size={20} />}
          loading={registering}
          onConfirm={handleRegisterAnyway}
          onCancel={() => setConflictTerm(null)}
        />
      )}
    </div>
  );
}
