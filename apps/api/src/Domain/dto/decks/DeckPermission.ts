/** Permission level granted when sharing. EDIT implies VIEW. */
export type SharePermission = "view" | "edit";

/** Effective permission a given assistant has on a deck. owner > edit > view. */
export type DeckPermission = "owner" | "edit" | "view";
