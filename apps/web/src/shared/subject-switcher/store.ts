import type { Subject } from "../models/Subject";

/**
 * The subject being worked on, one for the whole app. A page that needs a subject offers its
 * list while it is on screen; the top bar shows that list and the choice made there.
 */
interface SwitcherState {
  activeId: number | null;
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
let state: SwitcherState = { activeId: readStored(), choices: null };

function update(next: SwitcherState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const subscribeSwitcher = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const readSwitcher = () => state;

export function setActiveSubjectId(activeId: number) {
  if (activeId === state.activeId) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(activeId));
  } catch {
    // Storage can be unavailable in private browser contexts.
  }
  update({ ...state, activeId });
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
