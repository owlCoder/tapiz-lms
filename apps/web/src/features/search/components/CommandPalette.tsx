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
import { CommandPaletteRow } from "./CommandPaletteRow";
import { groupResults, type ResultSection } from "./groupResults";
import "./command-palette.css";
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

  // Every destination, offered as shortcuts before anything is typed
  const allFlat = useMemo<SearchResult[]>(() => {
    const out: SearchResult[] = [];
    for (const entry of navItems) {
      if (entry.kind === "item") out.push({ label: entry.item.label, to: entry.item.to, icon: entry.item.icon });
      else for (const item of entry.group.items) out.push({ label: item.label, to: item.to, group: entry.group.label, icon: item.icon });
    }
    return out;
  }, [navItems]);

  const showRecent = !query && recentSearches.length > 0;

  const sections = useMemo<ResultSection[]>(() => {
    if (query) {
      return groupResults(results, (item) => item.group ?? t(item.run ? "commandPalette.commandsGroup" : "commandPalette.pages"));
    }
    const out: ResultSection[] = [];
    if (showRecent) {
      const recent = recentSearches.flatMap((label) => allFlat.filter((r) => r.label === label).slice(0, 1));
      if (recent.length) out.push({ title: t("commandPalette.recent"), items: recent });
    }
    out.push({ title: t("commandPalette.suggested"), items: allFlat.slice(0, 8) });
    return out;
  }, [query, results, showRecent, recentSearches, allFlat, t]);

  // The arrow keys walk the rows in the order they are drawn.
  const ordered = useMemo(() => sections.flatMap((section) => section.items), [sections]);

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
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, ordered.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { const item = ordered[activeIdx]; if (item) navigate_to(item); }
    else if (e.key === "Escape") { setOpen(false); }
  };

  if (!open) return null;

  const recentTitle = t("commandPalette.recent");

  return createPortal(
    <div
      className="tapiz-backdrop fixed inset-0 z-90 flex items-start justify-center overflow-y-auto px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[clamp(2rem,10vh,7rem)] sm:pb-[12vh]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div role="dialog" aria-modal="true" aria-label={t("commandPalette.placeholder")} className="palette tapiz-dialog animate-scale-in">
        <div className="palette-head">
          <div className="palette-field">
            <Search size={20} aria-hidden="true" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActiveIdx(0); }}
              onKeyDown={handleKeyDown}
              placeholder={t("commandPalette.placeholder")}
              aria-label={t("commandPalette.placeholder")}
              className="input-bare"
            />
            {query ? (
              <button type="button" onClick={() => { setQuery(""); setActiveIdx(0); }} aria-label={t("common.clearSearch")} className="palette-clear">
                <X size={15} />
              </button>
            ) : null}
            <kbd className="palette-key">Esc</kbd>
          </div>
        </div>

        <div className="palette-body">
          {ordered.length === 0 ? (
            <div className="palette-empty">
              <span className="tapiz-icon-tile size-12 rounded-2xl"><Search size={20} /></span>
              {t("commandPalette.noResults")}
            </div>
          ) : null}

          {sections.map((section, s) => {
            const offset = sections.slice(0, s).reduce((sum, previous) => sum + previous.items.length, 0);
            const isRecent = !query && section.title === recentTitle;
            return (
              <section key={section.title}>
                <h2 className="palette-section">
                  {section.title}
                  {isRecent ? (
                    <button type="button" onClick={() => clearRecent()} aria-label={t("common.clearSearch")}>
                      <X size={13} />
                    </button>
                  ) : null}
                </h2>
                <div className={`palette-list ${query ? "" : "is-grid"}`}>
                  {section.items.map((item, i) => (
                    <CommandPaletteRow
                      key={item.id ?? item.to}
                      label={item.label}
                      icon={isRecent ? <Clock size={16} /> : item.run ? <Zap size={16} /> : (item.icon ?? <ArrowRight size={16} />)}
                      active={offset + i === activeIdx}
                      onHover={() => setActiveIdx(offset + i)}
                      onSelect={() => navigate_to(item)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <div className="palette-foot">
          <span><kbd className="palette-key">↑↓</kbd>{t("commandPalette.navigate")}</span>
          <span><kbd className="palette-key">↵</kbd>{t("commandPalette.select")}</span>
          <span><kbd className="palette-key">Ctrl K</kbd>{t("sidebar.search")}</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
