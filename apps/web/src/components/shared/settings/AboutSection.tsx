import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "../../icons";

interface ChangelogEntry {
  version: string;
  date: string;
  badge: string | null;
  changes: string[];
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

export function AboutSection() {
  const [changelog, setChangelog] = useState<ChangelogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0); // 0‑based

  useEffect(() => {
    fetch("/changelog.json")
      .then((res) => res.json())
      .then((data: ChangelogEntry[]) => {
        setChangelog(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load changelog:", err);
        setLoading(false);
      });
  }, []);

  const totalPages = changelog.length;
  const currentEntry = changelog[currentPage];
  const pageNumber = currentPage + 1;

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage - 1);
    }
  };

  if (loading) {
    return (
      <div style={{ animation: "var(--animate-fade-in-up)" }} className="h-full flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1">
          <div className="max-w-3xl mx-auto text-center text-gray-500 py-12">
            Učitavanje izmena...
          </div>
        </div>
      </div>
    );
  }

  if (!currentEntry) return null;

  const pageNumbers = getPageNumbers(pageNumber, totalPages);

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }} className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto overflow-x-hidden pr-1">
        <div className="max-w-3xl mx-auto pb-6">
          {/* Release block for the current version */}
          <ReleaseBlock
            version={currentEntry.version}
            date={currentEntry.date}
            badge={currentEntry.badge || undefined}
          >
            {currentEntry.changes.map((change, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: change }} />
            ))}
          </ReleaseBlock>
        </div>
      </div>

      {/* Pagination - centered at the bottom, outside the scrollable area */}
      {totalPages > 1 && (
        <div className="flex justify-center py-4 border-t border-gray-100">
          <div className="flex items-center gap-1">
            {/* Previous button */}
            <button
              onClick={() => handlePageChange(pageNumber - 1)}
              disabled={pageNumber === 1}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
            >
              <ChevronLeft size={14} />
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
                    onClick={() => handlePageChange(p as number)}
                    className={`w-7 h-7 rounded-lg text-sm font-medium transition-all duration-200 ${
                      pageNumber === p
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
              onClick={() => handlePageChange(pageNumber + 1)}
              disabled={pageNumber >= totalPages}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
            >
              <span className="hidden sm:inline">Sledeća</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ReleaseBlock component unchanged
interface ReleaseBlockProps {
  children: React.ReactNode;
  version: string;
  date: string;
  badge?: string;
}

function ReleaseBlock({ children, version, date, badge }: ReleaseBlockProps) {
  return (
    <div className="mb-7 pb-6 border-b border-gray-200 last:border-0 last:mb-0 last:pb-0">
      <div className="flex items-center gap-2.5 mb-3.5 flex-wrap">
        {badge && (
          <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-200">
            {badge}
          </span>
        )}
        <span className="text-sm font-bold font-mono bg-white px-2 py-0.5 rounded-md border border-gray-200 text-gray-900">
          {version}
        </span>
        <span className="text-[11px] text-gray-500 ml-auto">{date}</span>
      </div>
      <ul className="list-none m-0 p-0 flex flex-col gap-2">
        {React.Children.map(children, (child) => (
          <li className="text-[13px] text-gray-700 pl-5 relative leading-relaxed before:content-['•'] before:absolute before:left-1 before:text-primary-600 before:text-xs">
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}