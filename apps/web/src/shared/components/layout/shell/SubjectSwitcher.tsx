import { useState, useSyncExternalStore } from "react";
import { Check, ChevronDown } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { readSwitcher, setActiveSubjectId, subscribeSwitcher } from "../../../subject-switcher/store";
import { SearchInput } from "../../shared/SearchInput";
import { useDisclosure } from "./useDisclosure";

/** Above this many subjects the list gets a search field. */
const SEARCH_FROM = 7;

/** The subject the current page works on, chosen in the top bar. */
export function SubjectSwitcher() {
  const { t } = useNamespace("subjects");
  const { activeId, choices } = useSyncExternalStore(subscribeSwitcher, readSwitcher);
  const { open, toggle, rootRef, buttonRef } = useDisclosure();
  const [query, setQuery] = useState("");

  if (!choices?.length) return null;

  const current = choices.find((s) => s.id === activeId) ?? choices[0];
  const wanted = query.trim().toLowerCase();
  const shown = choices.filter((s) => !wanted || [s.name, s.code, s.academicYear, s.smer].join(" ").toLowerCase().includes(wanted));

  return (
    <div ref={rootRef} data-help="subject-switcher" className="relative flex-none">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={`${t("selector.activeLabel")}: ${current.name}`}
        title={`${current.name} · ${current.academicYear}`}
        onClick={toggle}
        className="app-subject"
      >
        <span className="app-subject-code">{current.code || current.name}</span>
        <span className="app-subject-name">{current.name}</span>
        <ChevronDown size={14} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="app-menu app-subject-menu">
          {choices.length >= SEARCH_FROM && (
            <SearchInput value={query} onChange={setQuery} placeholder={t("selector.searchPlaceholder")} />
          )}
          {shown.length === 0 && <p className="px-3 py-2 text-sm text-txt-3">{t("selector.noResults")}</p>}
          <ul aria-label={t("selector.pickTitle")}>
            {shown.map((subject) => (
              <li key={subject.id}>
                <button
                  type="button"
                  aria-current={subject.id === current.id}
                  onClick={() => { setActiveSubjectId(subject.id); setQuery(""); toggle(); }}
                  className={`app-subject-option ${subject.id === current.id ? "is-active" : ""}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-txt-1">{subject.name}</span>
                    <span className="block truncate text-xs text-txt-3">{[subject.code, subject.academicYear, subject.smer].filter(Boolean).join(" · ")}</span>
                  </span>
                  {subject.id === current.id && <Check size={15} className="shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
