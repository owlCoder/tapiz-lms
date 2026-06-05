/** Permission level granted when sharing a form. EDIT implies VIEW. */
export type FormSharePermission = "view" | "edit";

/** Effective permission a given assistant has on a form. owner > edit > view. */
export type FormPermission = "owner" | "edit" | "view";
