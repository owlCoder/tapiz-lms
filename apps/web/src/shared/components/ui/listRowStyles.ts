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
  "group relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-border-hi/80 hover:shadow-md";

export const LIST_ROW_PADDING_CLASSNAME = "p-5";

export const LIST_ROW_CLASSNAME = `${LIST_ROW_SHELL_CLASSNAME} ${LIST_ROW_PADDING_CLASSNAME}`;

/** Nested/detail row inside a list row or side panel (attachments, bookings, registrations) - smaller, no hover. */
export const LIST_NESTED_ROW_CLASSNAME =
  "flex items-center justify-between rounded-xl border border-border/60 bg-ink-100/80 px-3 py-2";

/**
 * Aliases of the list-row shell above, for card grids (quizzes, question
 * banks, ...) that read as "cards" rather than "rows". Same look by design:
 * one card system across the app.
 */
export const CONTENT_CARD_SHELL_CLASSNAME = LIST_ROW_SHELL_CLASSNAME;

export const CONTENT_CARD_CLASSNAME = LIST_ROW_CLASSNAME;

/**
 * Denser variant for cards whose whole content is one title plus a couple of
 * short chips (rooms, equipment). The default `p-5` leaves such rows mostly
 * padding, so this trims the padding and radius to keep more items on screen.
 */
export const COMPACT_CARD_CLASSNAME = `${LIST_ROW_SHELL_CLASSNAME} rounded-xl px-4 py-3`;

/**
 * Grid for `COMPACT_CARD_CLASSNAME` lists. These cards hold one short title plus
 * a couple of badges, so a single full-width column wastes most of the row on
 * wide screens - two columns keep twice as many items in view.
 */
export const COMPACT_CARD_GRID_CLASSNAME = "grid grid-cols-1 gap-3 lg:grid-cols-2";

/** Faint domain-icon watermark bled off a card's bottom-right corner. */
export const CARD_EDGE_GLYPH_CLASSNAME =
  "pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]";

/** Watermark sized for `COMPACT_CARD_CLASSNAME`. */
export const COMPACT_CARD_EDGE_GLYPH_CLASSNAME =
  "pointer-events-none absolute -bottom-6 -right-5 h-20 w-20 rotate-12 text-primary-300 opacity-[0.045]";
