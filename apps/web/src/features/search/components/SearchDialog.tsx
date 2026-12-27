import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAtom, useSetAtom } from "jotai";
import { Search, X, useModalLifecycle, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { addRecentSearchAtom, clearRecentSearchesAtom, recentSearchesAtom } from "../../../store/command-palette";
import type { NavEntry } from "../../../types/NavItem";
import { useAuth } from "../../auth/hooks/useAuth";
import { useSearchActions } from "../hooks/useSearchActions";
import { useSearchRecords } from "../hooks/useSearchRecords";
import { KIND_ORDER, rank, sitemap, type SearchFilter, type SearchItem, type SearchSection } from "../models/search";
import { SearchFilters } from "./SearchFilters";
import { SearchResults } from "./SearchResults";

/** Mounted only while open, so every opening starts clean and asks for nothing while closed. */
export function SearchDialog({ navItems, onClose }: { navItems: NavEntry[]; onClose: () => void }) {
  const { t } = useNamespace("common");
  const navigate = useNavigate();
  const { user } = useAuth();
  const [recent] = useAtom(recentSearchesAtom);
  const addRecent = useSetAtom(addRecentSearchAtom);
  const clearRecent = useSetAtom(clearRecentSearchesAtom);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const dialog = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useModalLifecycle(true, onClose, dialog);

  const actions = useSearchActions();
  const records = useSearchRecords(user?.role, query);
  const groups = useMemo(() => sitemap(navItems, t("commandPalette.pages")), [navItems, t]);
  const pages = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  const filters = useMemo<SearchFilter[]>(() => {
    const role = user?.role;
    return ["all", "page", ...(role === "assistant" || role === "student" ? ["subject" as const] : []), ...(role === "assistant" ? ["student" as const] : []), "action"];
  }, [user?.role]);

  const title = (kind: (typeof KIND_ORDER)[number]) => t(`commandPalette.filters.${kind}`);
  const overview = !query.trim() && (filter === "all" || filter === "page");

  let sections: SearchSection[];
  if (query.trim()) {
    const items = [...pages, ...records.subjects, ...actions];
    const found = rank(items, query);
    if (records.students.length) found.push({ kind: "student", items: records.students });
    sections = found
      .filter((group) => filter === "all" || group.kind === filter)
      .map((group) => ({ key: group.kind, title: title(group.kind), items: group.items }));
  } else if (overview) {
    const again = filter === "all"
      ? recent.flatMap((label) => pages.filter((page) => page.label === label).slice(0, 1))
      : [];
    sections = [
      ...(again.length ? [{ key: "recent", title: t("commandPalette.recent"), items: again.map((page) => ({ ...page, id: `recent-${page.id}` })) }] : []),
      ...groups,
    ];
  } else {
    const items = filter === "subject" ? records.subjects : filter === "action" ? actions : [];
    sections = items.length ? [{ key: filter, title: title(filter as (typeof KIND_ORDER)[number]), items }] : [];
  }

  const ordered = sections.flatMap((section) => section.items);

  const select = (item: SearchItem) => {
    onClose();
    // An action runs in place and is not remembered: recents re-offer destinations.
    if (item.run) return item.run();
    if (!item.to) return;
    if (item.kind === "page") addRecent(item.label);
    navigate(item.to);
  };

  const restart = (next: { query?: string; filter?: SearchFilter }) => {
    if (next.query !== undefined) setQuery(next.query);
    if (next.filter !== undefined) setFilter(next.filter);
    setActiveIndex(0);
    input.current?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((i) => Math.min(i + 1, ordered.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)); }
    else if (event.key === "Enter" && ordered[activeIndex]) { event.preventDefault(); select(ordered[activeIndex]); }
  };

  const empty = !query.trim() && filter === "student" ? t("commandPalette.typeStudent") : records.searching ? t("commandPalette.searching") : t("commandPalette.noResults");

  return (
    <div
      className="tapiz-backdrop search-backdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("sidebar.search")} className="search-dialog tapiz-dialog">
        <div className="search-field">
          <Search size={20} aria-hidden="true" />
          <input
            ref={input}
            autoFocus
            value={query}
            onChange={(event) => restart({ query: event.target.value })}
            onKeyDown={onKeyDown}
            placeholder={t("commandPalette.placeholder")}
            aria-label={t("commandPalette.placeholder")}
            className="input-bare"
          />
          <button type="button" onClick={query ? () => restart({ query: "" }) : onClose} aria-label={query ? t("common.clearSearch") : t("common.close")} className="search-close">
            <X size={18} />
          </button>
        </div>

        <div className="search-filters">
          <SearchFilters filters={filters} active={filter} onChange={(next) => restart({ filter: next })} />
        </div>

        <div className="search-body">
          {ordered.length ? (
            <SearchResults sections={sections} activeIndex={activeIndex} overview={overview} onHover={setActiveIndex} onSelect={select} />
          ) : (
            <EmptyState surface={false} size="compact" icon={<Search />} title={empty} description={query.trim() && !records.searching ? t("commandPalette.noResultsHint") : undefined} />
          )}
        </div>

        <div className="search-foot">
          <span><kbd>↑↓</kbd>{t("commandPalette.navigate")}</span>
          <span><kbd>↵</kbd>{t("commandPalette.select")}</span>
          <span><kbd>Esc</kbd>{t("common.close")}</span>
          {overview && filter === "all" && recent.length > 0 && (
            <button type="button" onClick={() => clearRecent()}>{t("commandPalette.clearRecent")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
