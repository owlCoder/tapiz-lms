import { Button, Check, Clock, Edit, Eye, FileText } from "@tapizlabs/ui";
import type { StudentFormSummary } from "@tapizlabs/sdk/contracts";
import { formatPublicFormDateTime } from "../public-form/utils";

interface StudentFormsListProps {
  forms: StudentFormSummary[];
  isLoading: boolean;
  emptyLabel: string;
  respondedLabel: string;
  notRespondedLabel: string;
  openUntilLabel: string;
  fillLabel: string;
  viewMyAnswerLabel: string;
  onOpen: (formId: number) => void;
}

export function StudentFormsList({
  forms,
  isLoading,
  emptyLabel,
  respondedLabel,
  notRespondedLabel,
  openUntilLabel,
  fillLabel,
  viewMyAnswerLabel,
  onOpen,
}: StudentFormsListProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl border border-border bg-ink-200" />
        ))}
      </div>
    );
  }

  if (forms.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-ink-100 px-6 py-10 text-center">
        <FileText size={20} className="text-txt-4" />
        <p className="text-sm text-txt-3">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {forms.map((form) => (
        <div
          key={form.id}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-ink-100 px-5 py-4 transition-colors hover:border-border-hi hover:bg-ink-200"
        >
          <div className="min-w-0 space-y-1">
            <p className="truncate text-sm font-semibold text-txt-1">{form.title}</p>
            {form.description && <p className="truncate text-xs text-txt-3">{form.description}</p>}
            {form.closeAt && (
              <p className="flex items-center gap-1.5 text-xs text-txt-4">
                <Clock size={12} className="shrink-0" />
                {openUntilLabel} <strong className="font-medium text-txt-3">{formatPublicFormDateTime(form.closeAt)}</strong>
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {form.hasResponded ? (
              <span className="flex items-center gap-1 rounded-full bg-primary-300/12 px-2.5 py-1 text-xs font-semibold text-primary-300">
                <Check size={12} /> {respondedLabel}
              </span>
            ) : (
              <span className="rounded-full bg-ink-300 px-2.5 py-1 text-xs font-medium text-txt-3">{notRespondedLabel}</span>
            )}
            <Button
              variant="secondary"
              size="xs"
              icon={form.hasResponded ? <Eye size={13} /> : <Edit size={13} />}
              onClick={() => onOpen(form.id)}
            >
              {form.hasResponded ? viewMyAnswerLabel : fillLabel}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
