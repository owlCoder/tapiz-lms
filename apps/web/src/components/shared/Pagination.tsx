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
    <div
      className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 mt-2"
      style={{ borderTop: "1px solid var(--color-border)" }}
    >
      {/* Item range */}
      <span className="text-xs order-2 sm:order-1" style={{ color: "var(--color-txt-4)" }}>
        {totalItems != null && from != null && to != null ? (
          <>Prikazano <span style={{ color: "var(--color-txt-2)" }}>{from}–{to}</span> od <span style={{ color: "var(--color-txt-2)" }}>{totalItems}</span></>
        ) : (
          <>Strana <span style={{ color: "var(--color-txt-2)" }}>{page}</span> od <span style={{ color: "var(--color-txt-2)" }}>{totalPages}</span></>
        )}
      </span>

      {/* Buttons */}
      <div className="flex items-center gap-1 order-1 sm:order-2">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          title="Prethodna"
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: "var(--color-txt-3)", background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
          onMouseEnter={e => { if (page !== 1) (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)"; }}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)"}
        >
          <Icon.ChevronLeft size={13} />
          <span className="hidden sm:inline">Prethodna</span>
        </button>

        <div className="flex items-center gap-1">
          {pageNumbers.map((p, i) =>
            p === "…" ? (
              <span key={`e-${i}`} className="w-7 text-center text-xs" style={{ color: "var(--color-txt-4)" }}>…</span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p as number)}
                className="w-7 h-7 text-xs font-medium transition-colors"
                style={page === p
                  ? { background: "var(--color-primary-300)", color: "var(--color-ink-100)", border: "1px solid var(--color-primary-300)" }
                  : { background: "var(--color-ink-300)", color: "var(--color-txt-3)", border: "1px solid var(--color-border-hi)" }
                }
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          title="Sledeća"
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: "var(--color-txt-3)", background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
          onMouseEnter={e => { if (page < totalPages) (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)"; }}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)"}
        >
          <span className="hidden sm:inline">Sledeća</span>
          <Icon.ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
