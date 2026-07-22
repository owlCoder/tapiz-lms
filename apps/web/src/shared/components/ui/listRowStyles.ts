/**
 * Shared "list row card" look used across feature list views (posts, materials,
 * practical activities, office-hours slots, exam terms, ...) so they read as one
 * consistent system instead of each feature drifting its own padding/hover values.
 *
 * Split in two because some rows have inline-expanding content below the header
 * (e.g. an edit form via `DeferredPanel`) that must sit flush against the card's
 * border, outside the padded area - those rows apply `LIST_ROW_SHELL_CLASSNAME`
 * on the outer wrapper and `LIST_ROW_PADDING_CLASSNAME` only on the header block.
 * Rows with no nested expanding content can just use `LIST_ROW_CLASSNAME`.
 */
export const LIST_ROW_SHELL_CLASSNAME =
  "group relative isolate overflow-hidden rounded-2xl border border-border/55 bg-ink-200/95 shadow-sm transition-[border-color,background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary-300/25 hover:bg-primary-300/5 hover:shadow-md";

export const LIST_ROW_PADDING_CLASSNAME = "p-5";

export const LIST_ROW_CLASSNAME = `${LIST_ROW_SHELL_CLASSNAME} ${LIST_ROW_PADDING_CLASSNAME}`;

/** Nested/detail row inside a list row or side panel (attachments, bookings, registrations) - smaller, no hover. */
export const LIST_NESTED_ROW_CLASSNAME =
  "flex items-center justify-between rounded-xl border border-border/60 bg-ink-100/80 px-3 py-2";
