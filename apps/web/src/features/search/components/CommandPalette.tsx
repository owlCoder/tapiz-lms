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
import { useNamespace } from "../../../i18n/useNamespace";
import { Search, X, Clock, ArrowRight } from "../../../shared/components/icons";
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
  const results = useMemo(() => {
    if (!query) return [];
    const seen = new Set<string>();
    return [...navResults, ...extraResults].filter((r) => {
      const key = r.to + r.label;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [query, navResults, extraResults]);

  // Suggested items when no query — first 5 nav items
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
      className="fixed inset-0 z-50 flex items-start sm:items-start justify-center px-4 sm:px-0"
      style={{ background: "rgba(5,6,8,0.80)", backdropFilter: "blur(2px)", paddingTop: "clamp(5vh, 10vh, 12vh)" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div className="cmd-panel w-full max-w-130 bg-ink-200 border border-border-hi border-t-2 border-t-primary-300 shadow-2xl animate-scale-in">

        {/* Input row */}
        <div className="flex items-center gap-3 px-4 h-13 border-b border-border-hi bg-ink-100 focus-within:outline-none focus-within:ring-0 focus-within:shadow-none">
          <Search size={15} className="shrink-0 text-primary-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("commandPalette.placeholder")}
            className="cmd-input flex-1 bg-transparent border-none outline-none ring-0 focus:outline-none focus:ring-0 font-mono text-[13px] text-txt-1 tracking-tight"
          />
          {query && (
            <button onClick={() => setQuery("")} className="shrink-0 text-txt-4 leading-none">
              <X size={13} />
            </button>
          )}
          <kbd className="font-mono text-[9px] text-txt-4 bg-ink-300 border border-border-hi px-1.5 py-0.5 shrink-0 tracking-widest">
            ESC
          </kbd>
        </div>

        {/* Section label */}
        {sectionLabel && (
          <div className="flex items-center justify-between px-4 pt-3 pb-1">
            <span className="font-mono text-[9px] font-bold tracking-[0.14em] uppercase text-primary-400">
              {sectionLabel}
            </span>
            {showRecent && (
              <button onClick={() => clearRecent()} className="text-txt-4 hover:text-txt-2 leading-none">
                <X size={11} />
              </button>
            )}
          </div>
        )}

        {/* Results */}
        <div className="max-h-90 overflow-y-auto">
          {displayItems.length === 0 && (
            <div className="py-9 text-center font-mono text-[11px] text-txt-4">
              {t("commandPalette.noResults")}
            </div>
          )}

          {displayItems.map((item, i) => {
            const isActive = i === activeIdx;
            const icon = (!query && showRecent) ? <Clock size={14} /> : (item.icon ?? <ArrowRight size={14} />);
            return (
              <button
                key={item.to || item.label}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => navigate_to(item)}
                className={`flex items-center gap-3 w-full px-4 py-2.5 text-left cursor-pointer border-l-2 transition-none ${isActive ? "bg-ink-300 border-l-primary-400" : "bg-transparent border-l-transparent"}`}
              >
                <span className={`shrink-0 ${isActive ? "text-primary-400" : "text-txt-4"}`}>
                  {icon}
                </span>
                <span className="flex-1 flex items-baseline gap-2">
                  <span className={`font-mono text-[12px] ${isActive ? "text-txt-1" : "text-txt-2"}`}>
                    {item.label}
                  </span>
                  {item.group && (
                    <span className="font-mono text-[10px] text-txt-4 tracking-wide">
                      {item.group}
                    </span>
                  )}
                </span>
                {isActive && <ArrowRight size={11} className="shrink-0 text-primary-400" />}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 px-4 py-2 border-t border-border bg-ink-300">
          {[["UP/DN", t("commandPalette.navigate")], ["ENTER", t("commandPalette.select")]].map(([key, label]) => (
            <span key={key} className="flex items-center gap-1.5">
              <kbd className="font-mono text-[9px] text-txt-4 bg-ink-400 border border-border-hi px-1.5 py-0.5 tracking-wide">
                {key}
              </kbd>
              <span className="font-mono text-[10px] text-txt-4">{label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
