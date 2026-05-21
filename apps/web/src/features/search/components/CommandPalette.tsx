import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAtom, useSetAtom } from "jotai";
import { commandPaletteOpenAtom, recentSearchesAtom, addRecentSearchAtom, clearRecentSearchesAtom } from "../../../store/commandPaletteAtom";
import { useSearch, type SearchResult } from "../hooks/useSearch";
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

  const results = useSearch(query, navItems);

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
      className="fixed inset-0 z-50 flex items-start justify-center"
      style={{ background: "rgba(5,6,8,0.80)", backdropFilter: "blur(2px)", paddingTop: "10vh" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div
        className="w-full"
        style={{
          maxWidth: 520,
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.8)",
          animation: "var(--animate-scale-in)",
        }}
      >
        {/* Input */}
        <div
          className="flex items-center gap-3 px-4 py-3"
          style={{ borderBottom: "1px solid var(--color-border-hi)" }}
        >
          <Search size={15} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("commandPalette.placeholder")}
            style={{
              flex: 1, background: "transparent", border: "none", outline: "none",
              fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--color-txt-1)",
            }}
          />
          {query
            ? <button onClick={() => setQuery("")} style={{ color: "var(--color-txt-4)", flexShrink: 0, lineHeight: 1 }}><X size={13} /></button>
            : null
          }
          <kbd style={{
            fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)",
            background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)",
            padding: "2px 6px", flexShrink: 0, letterSpacing: "0.08em",
          }}>ESC</kbd>
        </div>

        {/* Section label */}
        {sectionLabel && (
          <div style={{
            padding: "10px 16px 4px", display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--color-primary-300)" }}>
              {sectionLabel}
            </span>
            {showRecent && (
              <button onClick={() => clearRecent()} style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer", letterSpacing: "0.06em" }}>
                <X size={11} />
              </button>
            )}
          </div>
        )}

        {/* Results */}
        <div style={{ maxHeight: 360, overflowY: "auto" }}>
          {displayItems.length === 0 && (
            <div style={{
              padding: "36px 16px", textAlign: "center",
              fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-4)",
            }}>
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
                style={{
                  display: "flex", alignItems: "center", gap: 10, width: "100%",
                  padding: "10px 16px",
                  background: isActive ? "var(--color-ink-300)" : "transparent",
                  borderLeft: isActive ? "2px solid var(--color-primary-300)" : "2px solid transparent",
                  border: "none",
                  cursor: "pointer", textAlign: "left",
                }}
              >
                <span style={{ color: isActive ? "var(--color-primary-300)" : "var(--color-txt-4)", flexShrink: 0 }}>
                  {icon}
                </span>
                <span style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 12,
                    color: isActive ? "var(--color-txt-1)" : "var(--color-txt-2)",
                  }}>
                    {item.label}
                  </span>
                  {item.group && (
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10,
                      color: "var(--color-txt-4)", marginLeft: 8, letterSpacing: "0.06em",
                    }}>
                      {item.group}
                    </span>
                  )}
                </span>
                {isActive && <ArrowRight size={11} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-4 px-4 py-2"
          style={{ borderTop: "1px solid var(--color-border)", background: "var(--color-ink-300)" }}
        >
          {[["↑↓", t("commandPalette.navigate")], ["↵", t("commandPalette.select")]].map(([key, label]) => (
            <span key={key} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <kbd style={{
                fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)",
                background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)",
                padding: "1px 5px",
              }}>{key}</kbd>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>{label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
