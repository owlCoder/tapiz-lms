import { useState, useSyncExternalStore } from "react";
import { Check, ChevronDown } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { readFaculty, selectFaculty, subscribeFaculty, type FacultyChoice } from "../../../faculty-switcher/store";
import { SearchInput } from "../../shared/SearchInput";
import { useDisclosure } from "./useDisclosure";

/** Above this many faculties the list gets a search field. */
const SEARCH_FROM = 7;

/** The faculty an administrator's page works on, chosen in the top bar. */
export function FacultySwitcher() {
  const { t } = useNamespace("common");
  const { selection, offer } = useSyncExternalStore(subscribeFaculty, readFaculty);
  const { open, toggle, rootRef, buttonRef } = useDisclosure();
  const [query, setQuery] = useState("");

  if (!offer) return null;

  const { choices, allowAll } = offer;
  const current: FacultyChoice | null = choices.find((faculty) => faculty.id === selection) ?? (allowAll ? null : choices[0]);
  const wanted = query.trim().toLowerCase();
  const shown = choices.filter((faculty) => !wanted || [faculty.name, faculty.shortName, faculty.universityName].join(" ").toLowerCase().includes(wanted));
  const name = current?.name ?? t("facultySwitcher.all");

  const option = (id: number | "all", title: string, detail: string) => {
    const active = id === (current?.id ?? "all");
    return (
      <li key={id}>
        <button
          type="button"
          aria-current={active}
          onClick={() => { selectFaculty(id); setQuery(""); toggle(); }}
          className={`app-subject-option ${active ? "is-active" : ""}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-txt-1">{title}</span>
            {detail && <span className="block truncate text-xs text-txt-3">{detail}</span>}
          </span>
          {active && <Check size={15} className="shrink-0" />}
        </button>
      </li>
    );
  };

  return (
    <div ref={rootRef} data-help="faculty-switcher" className="relative flex-none">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={`${t("facultySwitcher.label")}: ${name}`}
        title={name}
        onClick={toggle}
        className="app-subject"
      >
        <span className="app-subject-code">{current?.shortName ?? t("facultySwitcher.allShort")}</span>
        <span className="app-subject-name">{name}</span>
        <ChevronDown size={14} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="app-menu app-subject-menu">
          {choices.length >= SEARCH_FROM && (
            <SearchInput value={query} onChange={setQuery} placeholder={t("facultySwitcher.search")} />
          )}
          {shown.length === 0 && <p className="px-3 py-2 text-sm text-txt-3">{t("facultySwitcher.noResults")}</p>}
          <ul aria-label={t("facultySwitcher.label")}>
            {allowAll && !wanted && option("all", t("facultySwitcher.all"), "")}
            {shown.map((faculty) => option(faculty.id, faculty.name, [faculty.shortName, faculty.universityName].filter(Boolean).join(" · ")))}
          </ul>
        </div>
      )}
    </div>
  );
}
