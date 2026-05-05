// Numbered pagination control with prev/next buttons.
import * as Icon from "../icons";

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
}

function getPageNumbers(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  if (page > 3) pages.push("…");
  for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
  if (page < totalPages - 2) pages.push("…");
  pages.push(totalPages);
  return pages;
}

export function Pagination({ page, totalPages, onChange, totalItems, pageSize }: Props) {
  if (totalPages <= 1) return null;

  const pageNumbers = getPageNumbers(page, totalPages);
  const from = pageSize ? (page - 1) * pageSize + 1 : null;
  const to = pageSize && totalItems ? Math.min(page * pageSize, totalItems) : null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-gray-100">
      {/* Item range indicator */}
      {totalItems != null && from != null && to != null ? (
        <span className="text-xs text-gray-500 order-2 sm:order-1">
          Prikazano <span className="font-medium text-gray-700">{from}–{to}</span> od{" "}
          <span className="font-medium text-gray-700">{totalItems}</span>
        </span>
      ) : (
        <span className="text-xs text-gray-500 order-2 sm:order-1">
          Strana <span className="font-medium text-gray-700">{page}</span> od{" "}
          <span className="font-medium text-gray-700">{totalPages}</span>
        </span>
      )}

      {/* Pagination buttons */}
      <div className="flex items-center gap-1 order-1 sm:order-2">
        {/* Previous button */}
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          title="Prethodna strana"
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
        >
          <Icon.ChevronLeft size={14} />
          <span className="hidden sm:inline">Prethodna</span>
        </button>

        {/* Page numbers */}
        <div className="flex items-center gap-1">
          {pageNumbers.map((p, i) =>
            p === "…" ? (
              <span key={`ellipsis-${i}`} className="w-9 text-center text-xs text-gray-400">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p as number)}
                className={`w-7 h-7 rounded-lg text-sm font-medium transition-all duration-200 ${
                  page === p
                    ? "bg-primary-600/80 text-white shadow-sm"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        {/* Next button */}
        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          title="Sledeća strana"
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
        >
          <span className="hidden sm:inline">Sledeća</span>
          <Icon.ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}