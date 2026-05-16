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
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border">
      {totalItems != null && from != null && to != null ? (
        <span className="font-mono text-[10px] text-txt-4 order-2 sm:order-1">
          Prikazano <span className="text-txt-2">{from}–{to}</span> od{" "}
          <span className="text-txt-2">{totalItems}</span>
        </span>
      ) : (
        <span className="font-mono text-[10px] text-txt-4 order-2 sm:order-1">
          Strana <span className="text-txt-2">{page}</span> od{" "}
          <span className="text-txt-2">{totalPages}</span>
        </span>
      )}

      <div className="flex items-center gap-1 order-1 sm:order-2">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          title="Prethodna strana"
          className="flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] text-txt-3 border border-border hover:text-txt-1 hover:border-border-hi disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Icon.ChevronLeft size={12} />
          <span className="hidden sm:inline">Prethodna</span>
        </button>

        <div className="flex items-center gap-1">
          {pageNumbers.map((p, i) =>
            p === "…" ? (
              <span key={`ellipsis-${i}`} className="w-7 text-center font-mono text-[10px] text-txt-4">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p as number)}
                className={`w-7 h-7 font-mono text-[10px] border transition-colors ${
                  page === p
                    ? "border-primary-300 bg-primary-300/10 text-primary-300"
                    : "border-border text-txt-3 hover:border-border-hi hover:text-txt-1"
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          title="Sledeća strana"
          className="flex items-center gap-1 px-2.5 py-1.5 font-mono text-[10px] text-txt-3 border border-border hover:text-txt-1 hover:border-border-hi disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <span className="hidden sm:inline">Sledeća</span>
          <Icon.ChevronRight size={12} />
        </button>
      </div>
    </div>
  );
}
