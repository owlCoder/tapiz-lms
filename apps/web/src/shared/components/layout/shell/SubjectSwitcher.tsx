import { useState, useSyncExternalStore } from "react";
import { Check, ChevronDown } from "@stative/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { readSwitcher, resolveSubject, setActiveSubjectId, subscribeSwitcher } from "../../../subject-switcher/store";
import { courseKey, groupCourses, sortCourses } from "../../../models/courses";
import { YearChips } from "../../ui/YearChips";
import { SearchInput } from "../../shared/SearchInput";
import { useDisclosure } from "./useDisclosure";

/** Above this many subjects the list gets a search field. */
const SEARCH_FROM = 7;

/** The subject the current page works on, chosen in the top bar. */
export function SubjectSwitcher() {
  const { t } = useNamespace("subjects");
  const { activeId, picked, choices } = useSyncExternalStore(subscribeSwitcher, readSwitcher);
  const { open, toggle, rootRef, buttonRef } = useDisclosure();
  const [query, setQuery] = useState("");

  if (!choices?.length) return null;

  const courses = sortCourses(groupCourses(choices));
  const current = resolveSubject(choices, { activeId, picked }) ?? choices[0]!;
  const course = courses.find((item) => item.key === courseKey(current))!;
  const older = current.id !== course.latest.id;
  const wanted = query.trim().toLowerCase();
  const shown = courses.filter(({ latest }) => !wanted || [latest.name, latest.code, latest.smer].join(" ").toLowerCase().includes(wanted));
  const choose = (subjectId: number) => { setActiveSubjectId(subjectId); setQuery(""); toggle(); };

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
        {/* An older year is easy to forget about, so it is named on the button itself. */}
        {older && <span className="app-subject-year">{current.academicYear}</span>}
        <ChevronDown size={14} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="app-menu app-subject-menu">
          {course.years.length > 1 && (
            <div className="app-subject-years">
              <p className="text-xs font-semibold text-txt-3">{t("years.label")}</p>
              <YearChips years={course.years} selectedId={current.id} onSelect={choose} />
            </div>
          )}
          {courses.length >= SEARCH_FROM && (
            <SearchInput value={query} onChange={setQuery} placeholder={t("selector.searchPlaceholder")} />
          )}
          {shown.length === 0 && <p className="px-3 py-2 text-sm text-txt-3">{t("selector.noResults")}</p>}
          <ul aria-label={t("selector.pickTitle")}>
            {shown.map(({ key, latest }) => {
              const active = key === course.key;
              const subject = active ? current : latest;
              return (
                <li key={key}>
                  <button
                    type="button"
                    aria-current={active}
                    onClick={() => choose(subject.id)}
                    className={`app-subject-option ${active ? "is-active" : ""}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-txt-1">{subject.name}</span>
                      <span className="block truncate text-xs text-txt-3">{[subject.code, subject.academicYear, subject.smer].filter(Boolean).join(" · ")}</span>
                    </span>
                    {active && <Check size={15} className="shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
