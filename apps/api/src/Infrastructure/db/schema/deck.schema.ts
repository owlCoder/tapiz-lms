import {
  pgTable, serial, varchar, integer, timestamp, jsonb, uuid, index, uniqueIndex, check,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

/** A new deck starts with one empty slide so the editor never opens on an empty canvas. */
const EMPTY_DECK: { version: number; slides: unknown[] } = { version: 1, slides: [] };

export const deckFolders = pgTable("deck_folders", {
  id:           serial("id").primaryKey(),
  subject_id:   integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  parent_id:    integer("parent_id").references((): AnyPgColumn => deckFolders.id, { onDelete: "cascade" }),
  name:         varchar("name", { length: 200 }).notNull(),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  sort_order:   integer("sort_order").notNull().default(0),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_deck_folders_subject").on(t.subject_id, t.sort_order),
  index("idx_deck_folders_parent").on(t.parent_id),
  index("idx_deck_folders_assistant").on(t.assistant_id),
]);

/**
 * A slide deck. `slides` holds the whole deck structure as jsonb (positions, text,
 * shapes) — small and rewritten on every autosave, so it stays transactional with the
 * lease columns below. Image bytes never live here: an image element carries a
 * `storageKey` reference into the storage service (R2), validated by DeckContent.ts.
 */
export const decks = pgTable("decks", {
  id:                      serial("id").primaryKey(),
  title:                   varchar("title", { length: 300 }).notNull(),
  subject_id:              integer("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  folder_id:               integer("folder_id").references(() => deckFolders.id, { onDelete: "set null" }),
  owner_assistant_id:      integer("owner_assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  slides:                  jsonb("slides").notNull().default(EMPTY_DECK),
  deck_config:             jsonb("deck_config").notNull().default({}),
  sort_order:              integer("sort_order").notNull().default(0),
  editing_session_id:      uuid("editing_session_id"),
  editing_by_assistant_id: integer("editing_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  editing_expires_at:      timestamp("editing_expires_at", { withTimezone: true }),
  /*
   * Owner-set content freeze. Deliberately NOT the lease columns above: the lease expires on its
   * own after minutes, this stays until the owner clears it. Non-null means every content mutation
   * (slides, config, title, move, delete, lease acquisition) is refused, for shares as well.
   */
  locked_at:               timestamp("locked_at", { withTimezone: true }),
  locked_by_assistant_id:  integer("locked_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  createdAt:               timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:               timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("idx_decks_subject").on(t.subject_id, t.sort_order),
  index("idx_decks_folder").on(t.folder_id),
  index("idx_decks_owner").on(t.owner_assistant_id),
  index("idx_decks_editing_expires").on(t.editing_expires_at),
]);

export const deckShares = pgTable("deck_shares", {
  id:           serial("id").primaryKey(),
  deck_id:      integer("deck_id").references(() => decks.id, { onDelete: "cascade" }),
  folder_id:    integer("folder_id").references(() => deckFolders.id, { onDelete: "cascade" }),
  assistant_id: integer("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  permission:   varchar("permission", { length: 8 }).notNull(),
  shared_by:    integer("shared_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Partial: a row targets a deck XOR a folder, so the other column is NULL and must not
  // participate in uniqueness. Must stay in sync with sql/02_indexes.sql and with the
  // `targetWhere` predicates in the deck/folder share upserts.
  uniqueIndex("deck_shares_deck_assistant_unique").on(t.deck_id, t.assistant_id)
    .where(sql`${t.deck_id} IS NOT NULL`),
  uniqueIndex("deck_shares_folder_assistant_unique").on(t.folder_id, t.assistant_id)
    .where(sql`${t.folder_id} IS NOT NULL`),
  index("idx_deck_shares_assistant").on(t.assistant_id),
  check(
    "deck_shares_target_check",
    sql`(${t.deck_id} IS NOT NULL) <> (${t.folder_id} IS NOT NULL)`,
  ),
]);

export type DeckFolderRow = typeof deckFolders.$inferSelect;
export type DeckRow       = typeof decks.$inferSelect;
export type DeckShareRow  = typeof deckShares.$inferSelect;
