/** Permission level granted when sharing. EDIT implies VIEW. */
export type SharePermission = "view" | "edit";

/**
 * Effective permission a given assistant has on a document. owner > edit > view > subject.
 *
 * `subject` is implicit read-only access from teaching the subject, with no share row behind it.
 * Kept distinct from `view` so the "shared with me" badge only counts deliberate shares.
 * See the matching note in `decks/DeckPermission.ts`.
 */
export type DocumentPermission = "owner" | "edit" | "view" | "subject";
