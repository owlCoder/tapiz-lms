import { useState } from "react";
import { Button, Check, Clock, Edit, Eye, FileText } from "@tapizlabs/ui";
import type { StudentFormSummary } from "@tapizlabs/sdk/contracts";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { formatPublicFormDateTime } from "../public-form/utils";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../../shared/components/shared/TableEmptyState";

const PAGE_SIZE = 6;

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
  const [requestedPage, setRequestedPage] = useState(1);

  if (isLoading) {
    return (
      <PageLoadingState />
    );
  }

  if (forms.length === 0) {
    return (
      <TableEmptyState glyph="forms" message={emptyLabel} />
    );
  }

  const totalPages = Math.ceil(forms.length / PAGE_SIZE);
  const page = Math.min(requestedPage, totalPages);
  const pagedForms = forms.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-3">
      {pagedForms.map((form) => (
        <article
          key={form.id}
          className="tapiz-card tapiz-card-interactive flex w-full flex-col gap-4 p-4 [contain-intrinsic-size:auto_112px] [content-visibility:auto] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="tapiz-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <FileText size={16} />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="truncate text-sm font-semibold text-txt-1">{form.title}</p>
              {form.description ? <p className="line-clamp-2 text-xs leading-relaxed text-txt-3">{form.description}</p> : null}
              {form.closeAt ? (
                <p className="flex items-center gap-1.5 text-xs text-txt-4">
                  <Clock size={12} className="shrink-0" />
                  {openUntilLabel} <strong className="font-medium text-txt-3">{formatPublicFormDateTime(form.closeAt)}</strong>
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end">
            {form.hasResponded ? (
              <span className="flex items-center gap-1 rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1 text-xs font-semibold text-txt-2">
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
        </article>
      ))}

      {totalPages > 1 ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={forms.length}
          pageSize={PAGE_SIZE}
          onChange={setRequestedPage}
        />
      ) : null}
    </div>
  );
}
