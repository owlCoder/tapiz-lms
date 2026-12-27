// Sortable table of form responses with per-row detail/edit/delete actions.
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { FormResponse } from "../../models/FormResponse";
import { Button, ConfirmDialog, DataTable } from "@tapizlabs/ui";
import type { Column } from "@tapizlabs/ui";
import { dateLocale } from "../../../../utils/date";

interface ResponsesTableProps {
  responses: FormResponse[];
  questions: { id: number; label: string; type: string; position: number }[];
  onViewDetails?: (index: number) => void;
  onEditResponse?: (index: number) => void;
  onDeleteResponse?: (responseId: number) => void;
}

export function ResponsesTable({ responses, questions, onViewDetails, onEditResponse, onDeleteResponse }: ResponsesTableProps) {
  const { t, i18n } = useTranslation("forms");
  // A submitted response is student-provided data with no undo, and the trash button sits in the
  // same cluster as Details/Edit, so deletion is confirmed rather than immediate.
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString(dateLocale(), {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  const getAnswerDisplay = (answer: unknown): string | null => {
    if (answer === undefined || answer === null) return null;
    if (Array.isArray(answer)) return answer.join(", ");
    return String(answer);
  };

  const isUrl = (value: string) => {
    try {
      const url = new URL(value.trim());
      return url.protocol === "http:" || url.protocol === "https:";
    } catch { return false; }
  };

  const renderAnswerCell = (display: string | null) => {
    if (!display) return <span className="text-txt-3">-</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display} target="_blank" rel="noopener noreferrer"
        className="flex max-w-40 items-center gap-1 truncate text-txt-1 underline"
          title={display} onClick={e => e.stopPropagation()}
        >
          <span className="truncate">{display}</span>
          <Icon.ExternalLink size={11} className="shrink-0" />
        </a>
      );
    }
    return <span className="block max-w-40 truncate text-txt-2" title={display}>{display}</span>;
  };

  const renderAnswerMobile = (display: string | null) => {
    if (!display) return <span className="text-txt-3">-</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 break-all text-sm text-txt-1 underline"
          onClick={e => e.stopPropagation()}
        >
          <span>{display}</span>
          <Icon.ExternalLink size={11} className="shrink-0" />
        </a>
      );
    }
    return <span className="wrap-break-word text-sm text-txt-2">{display}</span>;
  };

  const columns = useMemo<Column<FormResponse>[]>(() => {
    const previewCols = questions.slice(0, 3);
    const hasMoreCols = questions.length > 3;

    const cols: Column<FormResponse>[] = [
      {
        id: "rowNum",
        header: "#",
        cell: (r) => (
          <span className="font-mono text-txt-3">
            {responses.indexOf(r) + 1}
          </span>
        ),
      },
      {
        id: "date",
        header: t("table.date"),
        cell: (r) => (
          <span className="whitespace-nowrap text-txt-3">
            {formatDate(r.submittedAt)}
          </span>
        ),
      },
      ...previewCols.map<Column<FormResponse>>((q) => ({
        id: `q-${q.id}`,
        header: <span className="block truncate max-w-40" title={q.label}>{q.label}</span>,
        className: "max-w-48",
        cell: (r) => renderAnswerCell(getAnswerDisplay(r.answers[q.id])),
      })),
    ];

    if (hasMoreCols) {
      cols.push({
        id: "moreFields",
        header: `+${questions.length - 3} ${t("table.moreFields")}`,
        cell: () => <span className="text-txt-3">···</span>,
      });
    }

    return cols;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, t, responses, i18n.language]);

  const rowButtons = (index: number, responseId: number) => (
    <div className="flex items-center justify-end gap-1">
      {onViewDetails && (
        <Button type="button" variant="secondary" size="sm" icon={<Icon.Eye size={14} />} onClick={() => onViewDetails(index)}>
          {t("table.details")}
        </Button>
      )}
      {onEditResponse && (
        <Button type="button" variant="ghost" size="sm" icon={<Icon.Edit size={14} />} onClick={() => onEditResponse(index)} title={t("modal.edit")} aria-label={t("modal.edit")} />
      )}
      {onDeleteResponse && (
        <Button type="button" variant="ghost" size="sm" icon={<Icon.Trash size={14} />} onClick={() => setConfirmId(responseId)} title={t("table.deleteConfirmAction")} aria-label={t("table.deleteConfirmAction")} />
      )}
    </div>
  );

  return (
    <>
      <DataTable<FormResponse>
        data={responses}
        columns={columns}
        rowKey={(r) => String(r.id)}
        emptyState={
          <span className="text-txt-3">{t("table.empty")}</span>
        }
        rowActions={(r) => rowButtons(responses.indexOf(r), r.id)}
        mobileCard={(r) => {
          const i = responses.indexOf(r);
          return (
            <div className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) p-3">
              <p className="font-mono text-xs text-txt-3">#{i + 1} · {formatDate(r.submittedAt)}</p>
              <dl className="my-2 flex flex-col gap-2">
                {questions.slice(0, 2).map((question) => (
                  <div key={question.id} className="min-w-0">
                    <dt className="text-xs font-semibold text-txt-3">{question.label}</dt>
                    <dd>{renderAnswerMobile(getAnswerDisplay(r.answers[question.id]))}</dd>
                  </div>
                ))}
              </dl>
              {questions.length > 2 && <p className="mb-2 text-xs text-txt-3">+ {questions.length - 2} {t("table.moreFields")}</p>}
              {rowButtons(i, r.id)}
            </div>
          );
        }}
      />

      {confirmId !== null && onDeleteResponse && (
        <ConfirmDialog
          title={t("table.deleteConfirmTitle")}
          description={t("table.deleteConfirmDescription")}
          confirmLabel={t("table.deleteConfirmAction")}
          danger
          icon={<Icon.Trash size={16} />}
          onConfirm={() => { onDeleteResponse(confirmId); setConfirmId(null); }}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </>
  );
}
