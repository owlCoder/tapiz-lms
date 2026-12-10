import { mysqlTable, int, varchar, datetime, json, index, uniqueIndex, check, type AnyMySqlColumn } from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { assistants } from "./auth.schema";
import { subjects } from "./subject.schema";

/** A new deck starts with one empty slide so the editor never opens on an empty canvas. */
const EMPTY_DECK: { version: number; slides: unknown[] } = { version: 1, slides: [] };

export const deckFolders = mysqlTable("deck_folders", {
  id:           int("id").autoincrement().primaryKey(),
  subject_id:   int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  parent_id:    int("parent_id").references((): AnyMySqlColumn => deckFolders.id, { onDelete: "cascade" }),
  name:         varchar("name", { length: 200 }).notNull(),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  sort_order:   int("sort_order").notNull().default(0),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:    datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_deck_folders_subject").on(t.subject_id, t.sort_order),
  index("idx_deck_folders_parent").on(t.parent_id),
  index("idx_deck_folders_assistant").on(t.assistant_id),
]);

/**
 * A slide deck. `slides` holds the whole deck structure as json (positions, text,
 * shapes) — small and rewritten on every autosave, so it stays transactional with the
 * lease columns below. Image bytes never live here: an image element carries a
 * `storageKey` reference into the storage service (R2), validated by DeckContent.ts.
 */
export const decks = mysqlTable("decks", {
  id:                      int("id").autoincrement().primaryKey(),
  title:                   varchar("title", { length: 300 }).notNull(),
  subject_id:              int("subject_id").notNull().references(() => subjects.id, { onDelete: "cascade" }),
  folder_id:               int("folder_id").references(() => deckFolders.id, { onDelete: "set null" }),
  owner_assistant_id:      int("owner_assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  slides:                  json("slides").notNull().default(EMPTY_DECK).$defaultFn(() => EMPTY_DECK),
  deck_config:             json("deck_config").notNull().default({}).$defaultFn(() => ({})),
  sort_order:              int("sort_order").notNull().default(0),
  editing_session_id:      varchar("editing_session_id", { length: 36 }),
  editing_by_assistant_id: int("editing_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  editing_expires_at:      datetime("editing_expires_at", { mode: "date", fsp: 6 }),
  /*
   * Owner-set content freeze. Deliberately NOT the lease columns above: the lease expires on its
   * own after minutes, this stays until the owner clears it. Non-null means every content mutation
   * (slides, config, title, move, delete, lease acquisition) is refused, for shares as well.
   */
  locked_at:               datetime("locked_at", { mode: "date", fsp: 6 }),
  locked_by_assistant_id:  int("locked_by_assistant_id").references(() => assistants.id, { onDelete: "set null" }),
  createdAt:               datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt:               datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  index("idx_decks_subject").on(t.subject_id, t.sort_order),
  index("idx_decks_folder").on(t.folder_id),
  index("idx_decks_owner").on(t.owner_assistant_id),
  index("idx_decks_editing_expires").on(t.editing_expires_at),
]);

export const deckShares = mysqlTable("deck_shares", {
  id:           int("id").autoincrement().primaryKey(),
  deck_id:      int("deck_id").references(() => decks.id, { onDelete: "cascade" }),
  folder_id:    int("folder_id").references(() => deckFolders.id, { onDelete: "cascade" }),
  assistant_id: int("assistant_id").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  permission:   varchar("permission", { length: 8 }).notNull(),
  shared_by:    int("shared_by").notNull().references(() => assistants.id, { onDelete: "cascade" }),
  createdAt:    datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (t) => [
  // Partial: a row targets a deck XOR a folder, so the other column is NULL and must not
  // participate in uniqueness. Must stay in sync with sql/02_indexes.sql and with the
  // `targetWhere` predicates in the deck/folder share upserts.
  uniqueIndex("deck_shares_deck_assistant_unique").on(t.deck_id, t.assistant_id),
  uniqueIndex("deck_shares_folder_assistant_unique").on(t.folder_id, t.assistant_id),
  index("idx_deck_shares_assistant").on(t.assistant_id),
  check(
    "deck_shares_target_check",
    sql`(${t.deck_id} IS NOT NULL) <> (${t.folder_id} IS NOT NULL)`,
  ),
]);

export type DeckFolderRow = typeof deckFolders.$inferSelect;
export type DeckRow       = typeof decks.$inferSelect;
export type DeckShareRow  = typeof deckShares.$inferSelect;
