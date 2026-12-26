// Sortable table of form responses with per-row detail/edit/delete actions.
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { FormResponse } from "../../models/FormResponse";
import { ConfirmDialog, DataTable } from "@tapizlabs/ui";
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
    if (!display) return <span style={{ color: "var(--color-txt-4)" }}>-</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display} target="_blank" rel="noopener noreferrer"
        className="flex max-w-40 items-center gap-1 truncate text-primary-300 transition-colors hover:underline"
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
    if (!display) return <span style={{ color: "var(--color-txt-4)" }}>-</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 break-all text-primary-300 transition-colors hover:underline"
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
          <span className="font-mono text-txt-4">
            {responses.indexOf(r) + 1}
          </span>
        ),
      },
      {
        id: "date",
        header: t("table.date"),
        cell: (r) => (
          <span className="whitespace-nowrap text-txt-4">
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
        cell: () => <span style={{ color: "var(--color-txt-4)" }}>···</span>,
      });
    }

    return cols;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, t, responses, i18n.language]);

  return (
    <>
      <DataTable<FormResponse>
        data={responses}
        columns={columns}
        rowKey={(r) => String(r.id)}
        emptyState={
          <span style={{ color: "var(--color-txt-4)" }}>{t("table.empty")}</span>
        }
        rowActions={(r) => {
          const i = responses.indexOf(r);
          return (
            <div className="flex items-center justify-end gap-1.5">
              {onViewDetails && (
                <button
                  onClick={() => onViewDetails(i)}
                  className="flex h-8 items-center gap-1.5 rounded-lg border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 text-xs font-semibold text-txt-1 transition-colors hover:bg-(--tapiz-selected-soft)"
                >
                  <Icon.Eye size={12} /> {t("table.details")}
                </button>
              )}
              {onEditResponse && (
                <button
                  onClick={() => onEditResponse(i)}
                  className="grid size-8 place-items-center rounded-lg border border-border/70 bg-ink-300/55 text-txt-2 transition-colors hover:border-border-hi hover:text-txt-1"
                >
                  <Icon.Edit size={12} />
                </button>
              )}
              {onDeleteResponse && (
                <button
                  onClick={() => setConfirmId(r.id)}
                  className="grid size-8 place-items-center rounded-lg border border-warn/22 bg-warn/6 text-warn transition-colors hover:bg-warn/12"
                >
                  <Icon.Trash size={12} />
                </button>
              )}
            </div>
          );
        }}
        mobileCard={(r) => {
          const i = responses.indexOf(r);
          const previewAnswers = questions.slice(0, 2).map(q => ({
            label: q.label,
            value: getAnswerDisplay(r.answers[q.id]),
          }));
          const remainingCount = questions.length - 2;
          return (
            <div
              className="rounded-2xl border border-border/55 bg-ink-100/48 p-4"
            >
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <span className="text-xs text-txt-4">#{i + 1}</span>
                  <p className="mt-0.5 text-xs text-txt-4">{formatDate(r.submittedAt)}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {onViewDetails && (
                    <button
                      onClick={() => onViewDetails(i)}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-2.5 text-xs font-semibold text-txt-1"
                    >
                      <Icon.Eye size={12} /> {t("table.details")}
                    </button>
                  )}
                  {onEditResponse && (
                    <button
                      onClick={() => onEditResponse(i)}
                      className="grid size-8 place-items-center rounded-lg border border-border/70 bg-ink-300/55 text-txt-2"
                    >
                      <Icon.Edit size={12} />
                    </button>
                  )}
                  {onDeleteResponse && (
                    <button
                      onClick={() => setConfirmId(r.id)}
                      className="grid size-8 place-items-center rounded-lg border border-warn/22 bg-warn/6 text-warn"
                    >
                      <Icon.Trash size={12} />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 space-y-2 border-t border-border/55 pt-2">
                {previewAnswers.map((ans, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="mb-0.5 text-2xs font-medium text-txt-4">
                      {ans.label}
                    </span>
                    {renderAnswerMobile(ans.value)}
                  </div>
                ))}
                {remainingCount > 0 && (
                  <div className="pt-1 text-xs text-txt-4">
                    + {remainingCount} {t("table.moreFields")}
                  </div>
                )}
              </div>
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
