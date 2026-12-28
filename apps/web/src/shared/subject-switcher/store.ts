import { courseOf, groupCourses } from "../models/courses";
import type { Subject } from "../models/Subject";

/**
 * The subject being worked on, one for the whole app. A page that needs a subject offers its
 * list while it is on screen; the top bar shows that list and the choice made there.
 */
interface SwitcherState {
  activeId: number | null;
  /** True once a subject was picked since the page loaded, so an older year stays open. */
  picked: boolean;
  /** The list offered by the page on screen; null when no page needs a subject. */
  choices: Subject[] | null;
}

const STORAGE_KEY = "tapiz:active-subject";

function readStored(): number | null {
  try {
    const id = Number(window.localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

const offers = new Map<symbol, Subject[]>();
const listeners = new Set<() => void>();
let state: SwitcherState = { activeId: readStored(), picked: false, choices: null };

function update(next: SwitcherState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const subscribeSwitcher = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const readSwitcher = () => state;

/**
 * The subject to show from a page's list. What is stored from an earlier visit names the course,
 * which then opens in its newest year; a year picked in this visit is kept as picked.
 */
export function resolveSubject(subjects: Subject[], { activeId, picked }: Pick<SwitcherState, "activeId" | "picked">): Subject | undefined {
  const course = courseOf(subjects, activeId);
  if (!course) return groupCourses(subjects)[0]?.latest;
  return picked ? course.years.find((year) => year.id === activeId) : course.latest;
}

export function setActiveSubjectId(activeId: number) {
  if (activeId === state.activeId && state.picked) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(activeId));
  } catch {
    // Storage can be unavailable in private browser contexts.
  }
  update({ ...state, activeId, picked: true });
}

export function offerSubjects(token: symbol, subjects: Subject[]) {
  offers.delete(token);
  offers.set(token, subjects);
  update({ ...state, choices: subjects });
}

export function withdrawSubjects(token: symbol) {
  offers.delete(token);
  update({ ...state, choices: [...offers.values()].pop() ?? null });
}
