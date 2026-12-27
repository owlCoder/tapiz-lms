import { useState } from "react";
import { Button, Check, EmptyState, Plus, Search, X } from "@tapizlabs/ui";
import { ListSearchInput } from "../../../../shared/components/ui/ListSearchInput";
import type { AssignItem } from "./types";

interface AssignListProps {
  searchPlaceholder: string;
  assignedTitle: string;
  availableTitle: string;
  emptyLabel: string;
  noOptionsLabel: string;
  addLabel: string;
  removeLabel: string;
  assigned: AssignItem[];
  /** Everything that can still be added. */
  candidates: AssignItem[];
  busy: boolean;
  onAssign: (id: number) => void;
  onRemove: (id: number) => void;
}

/** What is already there beside what can still be added, with one search over the second. */
export function AssignList({ searchPlaceholder, assignedTitle, availableTitle, emptyLabel, noOptionsLabel, addLabel, removeLabel, assigned, candidates, busy, onAssign, onRemove }: AssignListProps) {
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const found = needle ? candidates.filter((c) => `${c.title} ${c.meta}`.toLowerCase().includes(needle)) : candidates;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="min-w-0">
        <h3 className="mb-2 flex h-9 items-center gap-2 text-sm font-semibold text-txt-1">
          <Check size={15} aria-hidden="true" />{assignedTitle}<span className="text-txt-3 tabular-nums">{assigned.length}</span>
        </h3>
        <div className="h-72 overflow-y-auto rounded-xl border border-(--tapiz-card-border)">
          {assigned.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Check size={20} />} title={emptyLabel} />
          ) : (
            <ul className="divide-y divide-(--tapiz-card-border)">
              {assigned.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-txt-1">{item.title}</span>
                    <span className="block truncate text-xs text-txt-3">{item.meta}</span>
                  </span>
                  <Button variant="ghost" size="sm" iconOnly icon={<X size={14} />} title={`${removeLabel}: ${item.title}`} disabled={busy} onClick={() => onRemove(item.id)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="min-w-0" aria-label={availableTitle}>
        <div className="mb-2">
          <ListSearchInput value={search} onChange={setSearch} placeholder={searchPlaceholder} />
        </div>
        <div className="h-72 overflow-y-auto rounded-xl border border-dashed border-(--tapiz-control-border)">
          {found.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Search size={20} />} title={noOptionsLabel} />
          ) : (
            <ul className="divide-y divide-(--tapiz-card-border)">
              {found.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-txt-1">{item.title}</span>
                    <span className="block truncate text-xs text-txt-3">{item.meta}</span>
                  </span>
                  <Button variant="secondary" size="sm" icon={<Plus size={14} />} disabled={busy} onClick={() => onAssign(item.id)}>{addLabel}</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
