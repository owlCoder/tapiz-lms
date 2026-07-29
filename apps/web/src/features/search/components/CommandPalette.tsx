import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAtom, useSetAtom } from "jotai";
import {
  commandPaletteOpenAtom,
  recentSearchesAtom,
  addRecentSearchAtom,
  clearRecentSearchesAtom,
} from "../../../store/command-palette";
import { useSearch, type SearchResult } from "../hooks/useSearch";
import { useSearchExtras } from "../hooks/useSearchExtras";
import { useCommands } from "../hooks/useCommands";
import { useNamespace } from "../../../i18n/useNamespace";
import { Search, X, Clock, ArrowRight, Zap } from "@tapizlabs/ui";
import type { NavEntry } from "../../../types/NavItem";
import { createPortal } from "react-dom";

interface Props {
  navItems: NavEntry[];
}

export function CommandPalette({ navItems }: Props) {
  const { t } = useNamespace("common");
  const [open, setOpenRaw] = useAtom(commandPaletteOpenAtom);
  const [recentSearches] = useAtom(recentSearchesAtom);
  const addRecent = useSetAtom(addRecentSearchAtom);
  const clearRecent = useSetAtom(clearRecentSearchesAtom);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const setOpen = useCallback((val: boolean) => {
    if (val) { setQuery(""); setActiveIdx(0); }
    setOpenRaw(val);
  }, [setOpenRaw]);

  const navResults = useSearch(query, navItems);
  const extraResults = useSearchExtras(query);
  const commandResults = useCommands(query);
  const results = useMemo(() => {
    if (!query) return [];
    const seen = new Set<string>();
    // Commands last: a query like "s" should surface pages first, since navigating is what the
    // palette is mostly used for.
    return [...navResults, ...extraResults, ...commandResults].filter((r) => {
      const key = r.id ?? r.to + r.label;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [query, navResults, extraResults, commandResults]);

  // Suggested items when no query - first 5 nav items
  const allFlat = useMemo<SearchResult[]>(() => {
    const out: SearchResult[] = [];
    for (const entry of navItems) {
      if (entry.kind === "item") out.push({ label: entry.item.label, to: entry.item.to, icon: entry.item.icon });
      else for (const item of entry.group.items) out.push({ label: item.label, to: item.to, group: entry.group.label, icon: item.icon });
    }
    return out;
  }, [navItems]);

  const showRecent = !query && recentSearches.length > 0;

  const displayItems: SearchResult[] = useMemo(() => {
    if (query) return results;
    if (showRecent) return recentSearches.map((label) => allFlat.find((r) => r.label === label) ?? { label, to: "" });
    return allFlat.slice(0, 5);
  }, [query, results, showRecent, recentSearches, allFlat]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(t);
  }, [open]);

  const navigate_to = useCallback((item: SearchResult) => {
    // A command runs in place. It is not added to recents: those are used to re-offer
    // destinations, and re-offering "switch to dark theme" after you already did is noise.
    if (item.run) {
      setOpen(false);
      item.run();
      return;
    }
    if (!item.to) return;
    if (query) addRecent(item.label);
    setOpen(false);
    navigate(item.to);
  }, [query, addRecent, setOpen, navigate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, displayItems.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { const item = displayItems[activeIdx]; if (item) navigate_to(item); }
    else if (e.key === "Escape") { setOpen(false); }
  };

  if (!open) return null;

  const sectionLabel = query
    ? null
    : showRecent
      ? t("commandPalette.recent")
      : t("commandPalette.suggested");

  return createPortal(
    <div
      className="fixed inset-0 z-90 flex items-start justify-center overflow-y-auto px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-0 sm:pb-[12vh]"
      style={{ background: "color-mix(in srgb, var(--color-ink-000) 72%, transparent)", backdropFilter: "blur(8px)", paddingTop: "clamp(5vh, 10vh, 12vh)" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div className="cmd-panel relative flex w-full max-w-150 flex-col overflow-hidden rounded-2xl border border-border/70 bg-ink-200 shadow-2xl animate-scale-in">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full bg-primary-300/8 blur-3xl" />

        {/* Input row */}
        <div className="relative flex items-center gap-3 border-b border-border/50 bg-ink-100/70 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
            <Search size={16} />
          </span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("commandPalette.placeholder")}
            className="cmd-input input-bare flex-1 border-none bg-transparent text-base text-txt-1 outline-none"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} className="shrink-0 leading-none text-txt-4 transition-colors hover:text-txt-2">
              <X size={13} />
            </button>
          ) : null}
          <kbd className="shrink-0 rounded-lg border border-border/70 bg-ink-300 px-2 py-1 text-xs font-medium text-txt-4">
            Esc
          </kbd>
        </div>

        {/* Section label */}
        {sectionLabel ? (
          <div className="flex items-center justify-between px-4 pb-1 pt-3">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-txt-4">
              {sectionLabel}
            </span>
            {showRecent ? (
              <button type="button" onClick={() => clearRecent()} className="leading-none text-txt-4 transition-colors hover:text-txt-2">
                <X size={11} />
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Results */}
        <div className="max-h-100 overflow-y-auto p-2">
          {displayItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-txt-4">
              {t("commandPalette.noResults")}
            </div>
          ) : null}

          {displayItems.map((item, i) => {
            const isActive = i === activeIdx;
            const icon = (!query && showRecent)
              ? <Clock size={14} />
              : item.run
                ? <Zap size={14} />
                : (item.icon ?? <ArrowRight size={14} />);
            return (
              <button
                key={item.id ?? item.to ?? item.label}
                type="button"
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => navigate_to(item)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${isActive ? "border-primary-300/20 bg-primary-300/8 shadow-sm" : "border-transparent bg-transparent hover:bg-ink-300/50"}`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isActive ? "bg-primary-300/10 text-primary-300" : "bg-ink-300/70 text-txt-4"}`}>
                  {icon}
                </span>
                <span className="flex-1 flex items-baseline gap-2">
                  <span className={`text-sm font-medium ${isActive ? "text-txt-1" : "text-txt-2"}`}>
                    {item.label}
                  </span>
                  {item.group && (
                    <span className="text-xs text-txt-4">
                      {item.group}
                    </span>
                  )}
                </span>
                {isActive ? <ArrowRight size={13} className="shrink-0 text-primary-300" /> : null}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t border-border/50 bg-ink-100/70 px-4 py-2.5">
          {[["↑↓", t("commandPalette.navigate")], ["↵", t("commandPalette.select")]].map(([key, label]) => (
            <span key={key} className="flex items-center gap-1.5">
              <kbd className="rounded-lg border border-border/70 bg-ink-300 px-1.5 py-0.5 text-xs font-medium text-txt-4">
                {key}
              </kbd>
              <span className="text-xs text-txt-4">{label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
