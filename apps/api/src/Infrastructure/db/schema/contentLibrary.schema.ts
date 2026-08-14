import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, serial, timestamp, unique, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const facultyContentTaxonomies = pgTable("faculty_content_taxonomies", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdBy: integer("created_by").notNull(),
  updatedBy: integer("updated_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("faculty_content_taxonomies_kind_check", sql`${table.kind} IN ('tag', 'category')`),
  uniqueIndex("uq_faculty_content_taxonomy_active_name")
    .on(table.facultyId, table.kind, sql`lower(btrim(${table.name}))`)
    .where(sql`${table.archivedAt} IS NULL`),
  index("idx_faculty_content_taxonomy_scope").on(table.facultyId, table.kind, table.archivedAt),
]);

export const facultyContentReferences = pgTable("faculty_content_references", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull(),
  contentType: varchar("content_type", { length: 32 }).notNull(),
  contentId: integer("content_id").notNull(),
  subjectId: integer("subject_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("faculty_content_references_content_type_check", sql`${table.contentType} IN ('document', 'deck', 'form', 'material', 'quiz', 'practical_activity')`),
  unique("faculty_content_references_faculty_id_content_type_content_id_key").on(table.facultyId, table.contentType, table.contentId),
  index("idx_faculty_content_reference_filter").on(table.facultyId, table.contentType, table.subjectId),
]);

export const facultyContentReferenceTaxonomies = pgTable("faculty_content_reference_taxonomies", {
  referenceId: integer("reference_id").notNull().references(() => facultyContentReferences.id, { onDelete: "cascade" }),
  taxonomyId: integer("taxonomy_id").notNull().references(() => facultyContentTaxonomies.id, { onDelete: "restrict" }),
}, (table) => [
  primaryKey({ columns: [table.referenceId, table.taxonomyId] }),
  index("idx_faculty_content_reference_taxonomies_taxonomy").on(table.taxonomyId, table.referenceId),
]);

export const facultyContentCollections = pgTable("faculty_content_collections", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull(),
  ownerId: integer("owner_id").notNull(),
  ownerRole: varchar("owner_role", { length: 24 }).notNull(),
  scope: varchar("scope", { length: 16 }).notNull(),
  subjectId: integer("subject_id"),
  title: varchar("title", { length: 200 }).notNull(),
  description: varchar("description", { length: 2000 }),
  state: varchar("state", { length: 16 }).notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
}, (table) => [
  check("faculty_content_collections_owner_role_check", sql`${table.ownerRole} IN ('assistant', 'faculty_manager')`),
  check("faculty_content_collections_scope_check", sql`${table.scope} IN ('faculty', 'subject')`),
  check("faculty_content_collections_state_check", sql`${table.state} IN ('draft', 'published', 'archived')`),
  check("faculty_content_collections_scope_subject_check", sql`(${table.scope} = 'faculty' AND ${table.subjectId} IS NULL) OR (${table.scope} = 'subject' AND ${table.subjectId} IS NOT NULL)`),
  index("idx_faculty_content_collection_scope").on(table.facultyId, table.state, table.scope, table.subjectId, table.updatedAt.desc()),
]);

export const facultyContentCollectionItems = pgTable("faculty_content_collection_items", {
  collectionId: integer("collection_id").notNull().references(() => facultyContentCollections.id, { onDelete: "cascade" }),
  referenceId: integer("reference_id").notNull().references(() => facultyContentReferences.id, { onDelete: "restrict" }),
  position: integer("position").notNull(),
}, (table) => [
  primaryKey({ columns: [table.collectionId, table.referenceId] }),
  unique("faculty_content_collection_items_collection_id_position_key").on(table.collectionId, table.position),
  check("faculty_content_collection_items_position_check", sql`${table.position} >= 0`),
  index("idx_faculty_content_collection_items_reference").on(table.referenceId, table.collectionId),
]);
