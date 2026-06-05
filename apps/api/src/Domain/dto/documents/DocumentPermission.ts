/** Permission level granted when sharing. EDIT implies VIEW. */
export type SharePermission = "view" | "edit";

/** Effective permission a given assistant has on a document. owner > edit > view. */
export type DocumentPermission = "owner" | "edit" | "view";
