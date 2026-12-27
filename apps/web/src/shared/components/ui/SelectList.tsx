import { useState, type ReactNode } from "react";
import { Search } from "@tapizlabs/ui";
import { matchesQuery } from "../../../utils/search";
import { ListSearchInput } from "./ListSearchInput";
import { PageLoadingState } from "./skeleton/PageLoadingState";

export interface SelectListItem {
  id: number;
  title: string;
  meta?: string;
  badge?: ReactNode;
}

interface SelectListProps {
  items: SelectListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Offers a search box over the items when given. */
  search?: { placeholder: string; noMatches: string };
  /** A filter above the rows. */
  header?: ReactNode;
  /** Shown when there is nothing to list at all. */
  empty?: string;
  /** Pagination and the like, pinned under the list. */
  footer?: ReactNode;
  /** The rows are still on their way. */
  loading?: boolean;
}

/** The list side of a ListDetail page: one row per record. */
export function SelectList({ items, selectedId, onSelect, search, header, empty, footer, loading = false }: SelectListProps) {
  const [term, setTerm] = useState("");
  const query = term.trim();
  const shown = query ? items.filter((item) => matchesQuery(query, item.title, item.meta ?? "")) : items;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {header && <div className="border-b border-(--tapiz-card-border) p-2.5">{header}</div>}
      {search && (
        <div className="border-b border-(--tapiz-card-border) p-2.5">
          <ListSearchInput className="w-full" value={term} onChange={setTerm} placeholder={search.placeholder} />
        </div>
      )}
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
        {loading && <li><PageLoadingState size="compact" /></li>}
        {!loading && empty && items.length === 0 && <li className="px-2 py-8 text-center text-sm text-txt-4">{empty}</li>}
        {search && items.length > 0 && shown.length === 0 && (
          <li className="flex items-center justify-center gap-2 py-8 text-sm text-txt-4"><Search size={15} aria-hidden />{search.noMatches}</li>
        )}
        {shown.map((item) => {
          const selected = item.id === selectedId;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={selected || undefined}
                onClick={() => onSelect(item.id)}
                className={`flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg py-2 pl-4 pr-2.5 text-left ${selected ? "tapiz-list-selected" : "text-txt-1 hover:bg-(--tapiz-hover)"}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{item.title}</span>
                  {item.meta && <span className={`block truncate text-xs ${selected ? "opacity-75" : "text-txt-4"}`}>{item.meta}</span>}
                </span>
                {item.badge && <span className={`shrink-0 ${selected ? "rounded-full bg-(--tapiz-card-bg)" : ""}`}>{item.badge}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {footer && <div className="border-t border-(--tapiz-card-border) p-2">{footer}</div>}
    </div>
  );
}
