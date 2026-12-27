import { setActingFaculty } from "@tapizlabs/sdk/faculty-manager";

/**
 * The faculty an administrator is working in. A faculty screen offers the list while it is on
 * screen; the top bar shows that list and the choice made there.
 */
export interface FacultyChoice {
  id: number;
  name: string;
  shortName: string;
  universityName: string;
}

export interface FacultyOffer {
  choices: FacultyChoice[];
  /** The page also has a view across all faculties. */
  allowAll: boolean;
}

interface FacultySwitcherState {
  /** `null` until something was chosen. */
  selection: number | "all" | null;
  offer: FacultyOffer | null;
  /** The faculty the API requests are currently sent for. */
  appliedId: number | null;
}

const STORAGE_KEY = "tapiz:acting-faculty";

function readStored(): number | "all" | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "all") return "all";
    const id = Number(stored);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
let state: FacultySwitcherState = { selection: readStored(), offer: null, appliedId: null };

function update(next: Partial<FacultySwitcherState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export const subscribeFaculty = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const readFaculty = () => state;

export function selectFaculty(selection: number | "all") {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(selection));
  } catch {
    // Storage can be unavailable in private browser contexts.
  }
  update({ selection });
}

export function offerFaculties(offer: FacultyOffer | null) {
  update({ offer });
}

export function applyFaculty(appliedId: number) {
  setActingFaculty(appliedId);
  update({ appliedId });
}
