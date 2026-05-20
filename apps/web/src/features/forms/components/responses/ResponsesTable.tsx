// Sortable table of form responses with per-row detail action.
import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { FormResponse } from "../../models/FormResponse";

interface ResponsesTableProps {
  responses: FormResponse[];
  questions: { id: number; label: string; type: string; position: number }[];
  onViewDetails: (index: number) => void;
  onDeleteResponse?: (responseId: number) => void;
}

export function ResponsesTable({ responses, questions, onViewDetails, onDeleteResponse }: ResponsesTableProps) {
  const { t, i18n } = useTranslation("forms");
  const previewCols = questions.slice(0, 3);
  const hasMoreCols = questions.length > 3;

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(i18n.language, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getAnswerDisplay = (answer: unknown) => {
    if (answer === undefined || answer === null) return null;
    if (Array.isArray(answer)) return answer.join(", ");
    return String(answer);
  };

  const isUrl = (value: string) => {
    try {
      const url = new URL(value.trim());
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  };

  const renderAnswerCell = (display: string | null) => {
    if (!display) return <span className="text-gray-300">—</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-primary-600 hover:text-primary-800 hover:underline truncate max-w-40"
          title={display}
          onClick={e => e.stopPropagation()}
        >
          <span className="truncate">{display}</span>
          <Icon.ExternalLink size={11} className="shrink-0" />
        </a>
      );
    }
    return <span className="block truncate max-w-40" title={display}>{display}</span>;
  };

  const renderAnswerMobile = (display: string | null) => {
    if (!display) return <span className="text-gray-300">—</span>;
    if (isUrl(display)) {
      return (
        <a
          href={display}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-primary-600 hover:text-primary-800 hover:underline break-all"
          onClick={e => e.stopPropagation()}
        >
          <span>{display}</span>
          <Icon.ExternalLink size={11} className="shrink-0" />
        </a>
      );
    }
    return <span className="text-sm text-gray-800 wrap-break-word">{display}</span>;
  };

  return (
    <>
      {}
      <div className="hidden md:block card overflow-x-auto p-0">
        <table className="w-full text-sm min-w-max">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap w-10">#</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">{t("table.date")}</th>
              {previewCols.map(q => (
                <th key={q.id} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  <span className="block truncate max-w-40" title={q.label}>{q.label}</span>
                </th>
              ))}
              {hasMoreCols && (
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                  +{questions.length - 3} {t("table.moreFields")}
                </th>
              )}
              <th className="px-4 py-3 w-24" />
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-50">
            {responses.map((r, i) => (
              <tr key={r.id} className="hover:bg-gray-50/60 transition-colors group">
                <td className="px-4 py-3 text-xs text-gray-400 font-mono">{i + 1}</td>
                <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                  {formatDate(r.submittedAt)}
                </td>
                {previewCols.map(q => {
                  const display = getAnswerDisplay(r.answers[q.id]);
                  return (
                    <td key={q.id} className="px-4 py-3 text-gray-700 max-w-48">
                      {renderAnswerCell(display)}
                    </td>
                  );
                })}
                {hasMoreCols && (
                  <td className="px-4 py-3">
                    <span className="text-xs text-gray-300">···</span>
                  </td>
                )}
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      onClick={() => onViewDetails(i)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
                    >
                      <Icon.Eye size={12} /> {t("table.details")}
                    </button>
                    {onDeleteResponse && (
                      <button
                        onClick={() => onDeleteResponse(r.id)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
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
          <div className="text-center py-8 text-gray-400">{t("table.empty")}</div>
        )}
      </div>

      {}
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
              className="bg-white rounded-xl border border-gray-200 p-4 transition-all hover:border-gray-300 hover:shadow-sm"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-xs font-mono text-gray-400">#{i + 1}</span>
                  <p className="text-xs text-gray-500 mt-0.5">{formatDate(r.submittedAt)}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onViewDetails(i)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
                  >
                    <Icon.Eye size={12} /> {t("table.details")}
                  </button>
                  {onDeleteResponse && (
                    <button
                      onClick={() => onDeleteResponse(r.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <Icon.Trash size={12} />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 mt-2 pt-2 border-t border-gray-100">
                {previewAnswers.map((ans, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">
                      {ans.label}
                    </span>
                    {renderAnswerMobile(ans.value)}
                  </div>
                ))}
                {remainingCount > 0 && (
                  <div className="text-xs text-gray-400 pt-1">
                    + {remainingCount} {t("table.moreFields")}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {responses.length === 0 && (
          <div className="text-center py-8 text-gray-600">{t("table.empty")}</div>
        )}
      </div>
    </>
  );
}
