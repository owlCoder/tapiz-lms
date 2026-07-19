/**
 * Shared "list row card" look used across feature list views (posts, materials,
 * practical activities, office-hours slots, exam terms, ...) so they read as one
 * consistent system instead of each feature drifting its own padding/hover values.
 *
 * Split in two because some rows have inline-expanding content below the header
 * (e.g. an edit form via `DeferredPanel`) that must sit flush against the card's
 * border, outside the padded area — those rows apply `LIST_ROW_SHELL_CLASSNAME`
 * on the outer wrapper and `LIST_ROW_PADDING_CLASSNAME` only on the header block.
 * Rows with no nested expanding content can just use `LIST_ROW_CLASSNAME`.
 */
export const LIST_ROW_SHELL_CLASSNAME =
  "rounded-lg group border border-border-hi bg-ink-300 transition-colors hover:border-primary-300/40 hover:bg-ink-200";

export const LIST_ROW_PADDING_CLASSNAME = "px-4 py-3.5";

export const LIST_ROW_CLASSNAME = `${LIST_ROW_SHELL_CLASSNAME} ${LIST_ROW_PADDING_CLASSNAME}`;

/** Nested/detail row inside a list row or side panel (attachments, bookings, registrations) — smaller, no hover. */
export const LIST_NESTED_ROW_CLASSNAME =
  "rounded-lg flex items-center justify-between border border-border-hi bg-ink-300 px-3 py-2";
