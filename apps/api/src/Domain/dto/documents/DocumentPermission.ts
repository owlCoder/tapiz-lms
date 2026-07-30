/** Permission level granted when sharing. EDIT implies VIEW. */
export type SharePermission = "view" | "edit";

/**
 * Effective permission a given assistant has on a document. owner > edit > view > subject.
 *
 * `subject` is retained for compatibility with older clients. Current access policies resolve
 * subject membership to `edit`; only an explicit `view` share is read-only.
 */
export type DocumentPermission = "owner" | "edit" | "view" | "subject";
