import * as Icon from "../../icons";
import { FormResponse } from "../../../models/forms/FormResponse";

interface ResponsesTableProps {
  responses: FormResponse[];
  questions: { id: number; label: string; type: string; position: number }[];
  onViewDetails: (index: number) => void;
}

export function ResponsesTable({ responses, questions, onViewDetails }: ResponsesTableProps) {
  const previewCols = questions.slice(0, 3);
  const hasMoreCols = questions.length > 3;

  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm min-w-max">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap w-10">#</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Datum</th>
            {previewCols.map(q => (
              <th key={q.id} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                <span className="block truncate max-w-40" title={q.label}>{q.label}</span>
              </th>
            ))}
            {hasMoreCols && (
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                +{questions.length - 3} polja
              </th>
            )}
            <th className="px-4 py-3 w-24" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {responses.map((r, i) => (
            <tr key={r.id} className="hover:bg-gray-50/60 transition-colors group">
              <td className="px-4 py-3 text-xs text-gray-400 font-mono">{i + 1}</td>
              <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                {new Date(r.submittedAt).toLocaleString("sr-RS", {
                  day: "2-digit", month: "2-digit", year: "numeric",
                  hour: "2-digit", minute: "2-digit",
                })}
              </td>
              {previewCols.map(q => {
                const val = r.answers[q.id];
                const display = Array.isArray(val) ? val.join(", ") : (val ?? "");
                return (
                  <td key={q.id} className="px-4 py-3 text-gray-700 max-w-48">
                    <span className="block truncate max-w-40" title={display}>
                      {display || <span className="text-gray-300">—</span>}
                    </span>
                  </td>
                );
              })}
              {hasMoreCols && (
                <td className="px-4 py-3">
                  <span className="text-xs text-gray-300">···</span>
                </td>
              )}
              <td className="px-4 py-3 text-right">
                <button
                  onClick={() => onViewDetails(i)}
                  className="flex items-center gap-1.5 ml-auto px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                >
                  <Icon.Eye size={12} /> Detalji
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}