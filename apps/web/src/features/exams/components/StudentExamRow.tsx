import { useTranslation } from "react-i18next";
import type { StudentExamTerm } from "@tapizlabs/sdk/exams";
import { Button, Check, StatusBadge, X } from "@tapizlabs/ui";
import { formatDateTime } from "../../../utils/date";

interface StudentExamRowProps {
  term: StudentExamTerm;
  showSubject: boolean;
  highlighted: boolean;
  registering: boolean;
  unregistering: boolean;
  onRegister: () => void;
  onUnregister: () => void;
}

export function StudentExamRow({ term, showSubject, highlighted, registering, unregistering, onRegister, onUnregister }: StudentExamRowProps) {
  const { t } = useTranslation("subjects");
  const deadline = term.registrationDeadline ?? term.examAt;
  const registrationOpen = new Date(deadline) > new Date();
  const isFull = term.maxSeats != null && term.registeredCount >= term.maxSeats && !term.isRegistered;

  return (
    <li
      id={highlighted ? `notification-exam-${term.id}` : undefined}
      className={`flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-(--tapiz-card-border) px-4 py-3 ${highlighted ? "bg-(--tapiz-selected-soft)" : ""}`}
    >
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-semibold text-txt-1">{term.name}</p>
        {showSubject && <p className="truncate text-xs text-txt-3">{term.subjectName}</p>}
        <p className="text-xs text-txt-3">
          {formatDateTime(term.examAt)}
          {term.location ? ` · ${term.location}` : ""}
        </p>
        <p className="text-xs text-txt-4">
          {t("exams.card.deadline")}: {formatDateTime(deadline)}
          {term.maxSeats != null && ` · ${t("exams.card.registered", { count: term.registeredCount })} / ${term.maxSeats}`}
        </p>
        {term.isRegistered && term.assignedSlotAt && (
          <p className="text-xs font-semibold text-txt-1">{t("exams.student.yourSlot")}: {formatDateTime(term.assignedSlotAt)}</p>
        )}
        {term.notes && <p className="mt-1 text-xs text-txt-3">{term.notes}</p>}
      </div>

      {/* Full width on phones so the button is easy to reach with a thumb. */}
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
        {term.isRegistered ? (
          <>
            <StatusBadge variant="success" label={t("exams.student.registered")} />
            {registrationOpen && (
              <Button variant="secondary" icon={<X size={15} />} loading={unregistering} onClick={onUnregister}>
                {t("exams.student.unregister")}
              </Button>
            )}
          </>
        ) : registrationOpen ? (
          <Button variant="primary" className="w-full sm:w-auto" icon={!isFull ? <Check size={15} /> : undefined} loading={registering} disabled={isFull} onClick={onRegister}>
            {isFull ? t("exams.student.full") : t("exams.student.register")}
          </Button>
        ) : (
          <StatusBadge variant="inactive" label={t("exams.card.closed")} />
        )}
      </div>
    </li>
  );
}
