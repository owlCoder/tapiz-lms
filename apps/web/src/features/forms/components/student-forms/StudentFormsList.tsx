import { useState } from "react";
import { Button, Edit, EmptyState, Eye, FileText, StatusBadge } from "@tapizlabs/ui";
import type { StudentFormSummary } from "@tapizlabs/sdk/contracts";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { formatPublicFormDateTime } from "../public-form/utils";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

const PAGE_SIZE = 6;

interface StudentFormsListProps {
  forms: StudentFormSummary[];
  isLoading: boolean;
  emptyLabel: string;
  emptyHint: string;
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
  emptyHint,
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
      <EmptyState icon={<FileText size={22} />} title={emptyLabel} description={emptyHint} />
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
          className="flex w-full flex-col gap-3 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow) [contain-intrinsic-size:auto_112px] [content-visibility:auto] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-txt-1">{form.title}</p>
            {form.description ? <p className="line-clamp-2 text-sm text-txt-3">{form.description}</p> : null}
            {form.closeAt ? (
              <p className="text-xs text-txt-3">
                {openUntilLabel} {formatPublicFormDateTime(form.closeAt)}
              </p>
            ) : null}
            <StatusBadge variant={form.hasResponded ? "success" : "pending"} label={form.hasResponded ? respondedLabel : notRespondedLabel} />
          </div>
          <Button
            variant={form.hasResponded ? "secondary" : "primary"}
            size="sm"
            fullWidth
            className="sm:w-auto"
            icon={form.hasResponded ? <Eye size={14} /> : <Edit size={14} />}
            onClick={() => onOpen(form.id)}
          >
            {form.hasResponded ? viewMyAnswerLabel : fillLabel}
          </Button>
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
