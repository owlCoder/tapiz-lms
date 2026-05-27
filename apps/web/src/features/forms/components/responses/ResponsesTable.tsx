// Sortable table of form responses with per-row detail/edit/delete actions.
import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { FormResponse } from "../../models/FormResponse";

interface ResponsesTableProps {
  responses: FormResponse[];
  questions: { id: number; label: string; type: string; position: number }[];
  onViewDetails?: (index: number) => void;
  onEditResponse?: (index: number) => void;
  onDeleteResponse?: (responseId: number) => void;
}

export function ResponsesTable({ responses, questions, onViewDetails, onEditResponse, onDeleteResponse }: ResponsesTableProps) {
  const { t, i18n } = useTranslation("forms");
  const previewCols = questions.slice(0, 3);
  const hasMoreCols = questions.length > 3;

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString(i18n.language, {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  const getAnswerDisplay = (answer: unknown) => {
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
    if (!display) return <span style={{ color: "var(--color-txt-4)" }}>—</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 hover:underline truncate max-w-40"
          style={{ color: "var(--color-primary-400)" }}
          title={display} onClick={e => e.stopPropagation()}
        >
          <span className="truncate">{display}</span>
          <Icon.ExternalLink size={11} className="shrink-0" />
        </a>
      );
    }
    return <span className="block truncate max-w-40" title={display} style={{ color: "var(--color-txt-2)" }}>{display}</span>;
  };

  const renderAnswerMobile = (display: string | null) => {
    if (!display) return <span style={{ color: "var(--color-txt-4)" }}>—</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 hover:underline break-all"
          style={{ color: "var(--color-primary-400)" }}
          onClick={e => e.stopPropagation()}
        >
          <span>{display}</span>
          <Icon.ExternalLink size={11} className="shrink-0" />
        </a>
      );
    }
    return <span className="text-sm wrap-break-word" style={{ color: "var(--color-txt-2)" }}>{display}</span>;
  };

  const thStyle = "text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap";

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:block card overflow-x-auto p-0">
        <table className="w-full text-sm min-w-max">
          <thead>
            <tr style={{ background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border)" }}>
              <th className={`${thStyle} w-10`} style={{ color: "var(--color-txt-4)" }}>#</th>
              <th className={thStyle} style={{ color: "var(--color-txt-4)" }}>{t("table.date")}</th>
              {previewCols.map(q => (
                <th key={q.id} className={thStyle} style={{ color: "var(--color-txt-3)" }}>
                  <span className="block truncate max-w-40" title={q.label}>{q.label}</span>
                </th>
              ))}
              {hasMoreCols && (
                <th className={thStyle} style={{ color: "var(--color-txt-4)" }}>
                  +{questions.length - 3} {t("table.moreFields")}
                </th>
              )}
              <th className="px-4 py-3 w-32" />
            </tr>
          </thead>
          <tbody>
            {responses.map((r, i) => (
              <tr
                key={r.id}
                className="transition-colors"
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <td className="px-4 py-3 text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>{i + 1}</td>
                <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "var(--color-txt-4)" }}>
                  {formatDate(r.submittedAt)}
                </td>
                {previewCols.map(q => (
                  <td key={q.id} className="px-4 py-3 max-w-48">
                    {renderAnswerCell(getAnswerDisplay(r.answers[q.id]))}
                  </td>
                ))}
                {hasMoreCols && (
                  <td className="px-4 py-3">
                    <span className="text-xs" style={{ color: "var(--color-txt-4)" }}>···</span>
                  </td>
                )}
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {onViewDetails && (
                      <button
                        onClick={() => onViewDetails(i)}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors"
                        style={{ color: "var(--color-primary-400)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
                      >
                        <Icon.Eye size={12} /> {t("table.details")}
                      </button>
                    )}
                    {onEditResponse && (
                      <button
                        onClick={() => onEditResponse(i)}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors"
                        style={{ color: "var(--color-txt-2)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
                      >
                        <Icon.Edit size={12} />
                      </button>
                    )}
                    {onDeleteResponse && (
                      <button
                        onClick={() => onDeleteResponse(r.id)}
                        className="flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors"
                        style={{ color: "var(--color-danger, #f87171)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
                      >
                        <Icon.Trash size={12} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {responses.length === 0 && (
          <div className="text-center py-8 text-sm" style={{ color: "var(--color-txt-4)" }}>{t("table.empty")}</div>
        )}
      </div>

      {/* Mobile */}
      <div className="md:hidden space-y-3">
        {responses.map((r, i) => {
          const previewAnswers = questions.slice(0, 2).map(q => ({
            label: q.label,
            value: getAnswerDisplay(r.answers[q.id]),
          }));
          const remainingCount = questions.length - 2;

          return (
            <div
              key={r.id}
              className="p-4"
              style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>#{i + 1}</span>
                  <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>{formatDate(r.submittedAt)}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {onViewDetails && (
                    <button
                      onClick={() => onViewDetails(i)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors"
                      style={{ color: "var(--color-primary-400)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
                    >
                      <Icon.Eye size={12} /> {t("table.details")}
                    </button>
                  )}
                  {onEditResponse && (
                    <button
                      onClick={() => onEditResponse(i)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors"
                      style={{ color: "var(--color-txt-2)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
                    >
                      <Icon.Edit size={12} />
                    </button>
                  )}
                  {onDeleteResponse && (
                    <button
                      onClick={() => onDeleteResponse(r.id)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium transition-colors"
                      style={{ color: "var(--color-danger, #f87171)", border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
                    >
                      <Icon.Trash size={12} />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 mt-2 pt-2" style={{ borderTop: "1px solid var(--color-border)" }}>
                {previewAnswers.map((ans, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide mb-0.5" style={{ color: "var(--color-txt-4)" }}>
                      {ans.label}
                    </span>
                    {renderAnswerMobile(ans.value)}
                  </div>
                ))}
                {remainingCount > 0 && (
                  <div className="text-xs pt-1" style={{ color: "var(--color-txt-4)" }}>
                    + {remainingCount} {t("table.moreFields")}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {responses.length === 0 && (
          <div className="text-center py-8 text-sm" style={{ color: "var(--color-txt-4)" }}>{t("table.empty")}</div>
        )}
      </div>
    </>
  );
}
