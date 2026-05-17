interface Props {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}

export default function Pagination({ page, totalPages, onPage }: Props) {
  if (totalPages <= 1) return null;

  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        className="rounded border border-border px-2 py-1 text-xs text-txt-3 hover:text-txt-1 disabled:opacity-30"
      >
        ‹
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-xs text-txt-4">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p as number)}
            className={`rounded border px-2.5 py-1 text-xs font-medium ${
              p === page
                ? "border-primary-300 bg-primary-300/10 text-primary-300"
                : "border-border text-txt-3 hover:text-txt-1"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        onClick={() => onPage(page + 1)}
        disabled={page === totalPages}
        className="rounded border border-border px-2 py-1 text-xs text-txt-3 hover:text-txt-1 disabled:opacity-30"
      >
        ›
      </button>
    </div>
  );
}
