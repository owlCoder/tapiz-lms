import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamTerm } from "@tapizlabs/sdk/exams";
import { Button, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { formatDateTime } from "../../../utils/date";
import { useExamRegistrations } from "../hooks/useExams";

interface ExamTermCardProps {
  term: ExamTerm;
  onEdit: () => void;
  onDelete: () => void;
}

export function ExamTermCard({ term, onEdit, onDelete }: ExamTermCardProps) {
  const { t } = useTranslation("subjects");
  const [showRegistrations, setShowRegistrations] = useState(false);
  const { data: registrations = [], isLoading } = useExamRegistrations(showRegistrations ? term.id : null);

  const isPast = new Date(term.examAt) < new Date();
  const deadline = term.registrationDeadline ?? term.examAt;
  const registrationOpen = !isPast && new Date(deadline) > new Date();

  return (
    <div className="rounded-lg border border-border-hi bg-ink-300 px-4 py-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-ink-400 text-primary-300">
          <Icon.Calendar size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-txt-1">{term.name}</p>
          <p className="text-xs text-txt-3">
            {formatDateTime(term.examAt)}
            {term.location ? ` · ${term.location}` : ""}
          </p>
          <p className="text-xs text-txt-4">
            {t("exams.card.deadline")}: {formatDateTime(deadline)}
          </p>
        </div>
        <span className={`shrink-0 rounded-sm px-2 py-0.5 text-xs font-semibold ${registrationOpen ? "bg-ink-400 text-primary-300" : "bg-ink-400 text-txt-4"}`}>
          {registrationOpen ? t("exams.card.open") : t("exams.card.closed")}
        </span>
      </div>

      {term.notes && <p className="text-xs text-txt-3">{term.notes}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-txt-2 hover:text-txt-1"
          onClick={() => setShowRegistrations((v) => !v)}
        >
          <Icon.Users size={14} />
          {t("exams.card.registered", { count: term.registeredCount })}
          {term.maxSeats != null && ` / ${term.maxSeats}`}
          {showRegistrations ? <Icon.ChevronUp size={13} /> : <Icon.ChevronDown size={13} />}
        </button>
        <div className="flex gap-1.5">
          <Button variant="secondary" size="sm" icon={<Icon.Edit size={13} />} onClick={onEdit}>
            {t("exams.card.edit")}
          </Button>
          <Button variant="secondary" size="sm" icon={<Icon.Trash size={13} />} onClick={onDelete}>
            {t("exams.card.delete")}
          </Button>
        </div>
      </div>

      {showRegistrations && (
        <div className="space-y-1 border-t border-border pt-2">
          {isLoading && <Skeleton className="h-4 w-40" />}
          {!isLoading && registrations.length === 0 && (
            <p className="text-xs text-txt-4">{t("exams.card.noRegistrations")}</p>
          )}
          {registrations.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs">
              <span className="text-txt-2">{r.lastName} {r.firstName}</span>
              <span className="text-txt-4">{r.smer} {r.indexNumber}/{r.enrollmentYear}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
