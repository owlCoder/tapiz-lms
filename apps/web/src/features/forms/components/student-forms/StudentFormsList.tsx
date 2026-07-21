import { useState } from "react";
import { Button, Check, Clock, Edit, Eye, FileText } from "@tapizlabs/ui";
import type { StudentFormSummary } from "@tapizlabs/sdk/contracts";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { formatPublicFormDateTime } from "../public-form/utils";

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
      <div className="space-y-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-24 animate-pulse rounded-2xl border border-border/60 bg-ink-200 shadow-sm" />
        ))}
      </div>
    );
  }

  if (forms.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/70 bg-ink-100/50 px-6 py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-300/8 text-primary-300">
          <FileText size={20} />
        </span>
        <p className="text-sm text-txt-3">{emptyLabel}</p>
      </div>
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
          className="flex w-full flex-col gap-4 rounded-2xl border border-border/60 bg-ink-200/90 p-4 shadow-sm transition-[border-color,box-shadow,transform] duration-200 [contain-intrinsic-size:auto_112px] [content-visibility:auto] hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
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
