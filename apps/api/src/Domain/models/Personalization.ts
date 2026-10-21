import type { UserRole } from "../types";

/**
 * A user's own layout choices in the web app: pages pinned to the top of the menu and the home
 * page customization. Kept per account (role + id) so they follow the user to every device.
 */
export interface HomeLayout {
  /** Section ids in the user's order; empty means "as designed". */
  order: string[];
  hidden: string[];
  /** Chosen shortcut ids; `null` means the page's designed shortcuts. */
  shortcuts: string[] | null;
}

export interface Personalization {
  /** `null` until the user first saves pins (the web app migrates its old local copy then). */
  pinnedPages: string[] | null;
  /** `null` means the home page as designed. */
  homeLayout: HomeLayout | null;
}

/** A partial update: an omitted field is left as it is, `null` resets it. */
export type PersonalizationUpdate = Partial<Personalization>;

export interface PersonalizationOwner {
  userId: number;
  role: UserRole;
}

export const MAX_PINNED_PAGES = 6;
