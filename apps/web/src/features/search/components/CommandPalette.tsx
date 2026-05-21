import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAtom, useSetAtom } from "jotai";
import { commandPaletteOpenAtom, recentSearchesAtom, addRecentSearchAtom } from "../../../store/commandPaletteAtom";
import { useSearch, type SearchResult } from "../hooks/useSearch";
import { useNamespace } from "../../../i18n/useNamespace";
import { Search, X, Clock, ArrowRight } from "../../../shared/components/icons";
import type { NavEntry } from "../../../types/NavItem";

interface Props {
  navItems: NavEntry[];
}

export function CommandPalette({ navItems }: Props) {
  const { t } = useNamespace("common");
  const [open, setOpen] = useAtom(commandPaletteOpenAtom);
  const [recentSearches] = useAtom(recentSearchesAtom);
  const addRecent = useSetAtom(addRecentSearchAtom);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useSearch(query, navItems);
  const showRecent = !query && recentSearches.length > 0;
  const recentAsResults: SearchResult[] = recentSearches.map((label) => {
    const found = results.find((r) => r.label === label);
    return found ?? { label, to: "" };
  });

  const displayItems: SearchResult[] = query ? results : (showRecent ? recentAsResults : []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => { setActiveIdx(0); }, [query]);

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(3px)" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
    >
      <div
        style={{
          width: "100%", maxWidth: 560, background: "var(--color-ink-300)",
          border: "1px solid var(--color-border-hi)", boxShadow: "0 24px 64px rgba(0,0,0,0.7)",
          animation: "var(--animate-scale-in)",
          marginBottom: "10vh",
        }}
      >
        {/* Input row */}
        <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: "var(--color-border)" }}>
          <Search size={16} style={{ color: "var(--color-txt-3)", flexShrink: 0 }} />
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
          {query && (
            <button onClick={() => setQuery("")} style={{ color: "var(--color-txt-4)", flexShrink: 0 }}>
              <X size={14} />
            </button>
          )}
          <kbd style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "2px 6px", flexShrink: 0 }}>
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div style={{ maxHeight: 360, overflowY: "auto" }}>
          {displayItems.length === 0 && (
            <div style={{ padding: "24px 16px", textAlign: "center", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-4)" }}>
              {query ? t("commandPalette.noResults") : t("commandPalette.typeToSearch")}
            </div>
          )}

          {showRecent && !query && (
            <div style={{ padding: "8px 16px 4px", fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-txt-4)" }}>
              {t("commandPalette.recent")}
            </div>
          )}

          {displayItems.map((item, i) => (
            <button
              key={item.to || item.label}
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => navigate_to(item)}
              style={{
                display: "flex", alignItems: "center", gap: 10, width: "100%",
                padding: "10px 16px", background: i === activeIdx ? "var(--color-surface-2)" : "transparent",
                border: "none", cursor: "pointer", textAlign: "left",
              }}
            >
              <span style={{ color: "var(--color-primary-300)", flexShrink: 0 }}>
                {showRecent && !query ? <Clock size={14} /> : (item.icon ?? <ArrowRight size={14} />)}
              </span>
              <span style={{ flex: 1 }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--color-txt-1)" }}>{item.label}</span>
                {item.group && (
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginLeft: 8 }}>{item.group}</span>
                )}
              </span>
              {i === activeIdx && <ArrowRight size={12} style={{ color: "var(--color-txt-4)", flexShrink: 0 }} />}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 px-4 py-2 border-t" style={{ borderColor: "var(--color-border)" }}>
          {[["↑↓", t("commandPalette.navigate")], ["↵", t("commandPalette.select")]].map(([key, label]) => (
            <span key={key} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <kbd style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", background: "var(--color-surface-2)", border: "1px solid var(--color-border)", padding: "1px 5px" }}>{key}</kbd>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>{label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
