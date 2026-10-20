import { sql, desc } from "drizzle-orm";
import { check, foreignKey, index, int, mysqlTable, primaryKey, datetime, unique, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

export const facultyContentTaxonomies = mysqlTable("faculty_content_taxonomies", {
  id: int("id").autoincrement().primaryKey(),
  facultyId: int("faculty_id").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  archivedAt: datetime("archived_at", { mode: "date", fsp: 6 }),
  normalizedName: varchar("normalized_name", { length: 120 }).generatedAlwaysAs(sql`LOWER(TRIM(name))`, { mode: "virtual" }),
  activeNameGuard: int("active_name_guard").generatedAlwaysAs(sql`IF(archived_at IS NULL, 1, NULL)`, { mode: "virtual" }),
  createdBy: int("created_by").notNull(),
  updatedBy: int("updated_by").notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  check("faculty_content_taxonomies_kind_check", sql`${table.kind} IN ('tag', 'category')`),
  uniqueIndex("uq_faculty_content_taxonomy_active_name")
    .on(table.facultyId, table.kind, table.normalizedName, table.activeNameGuard),
  index("idx_faculty_content_taxonomy_scope").on(table.facultyId, table.kind, table.archivedAt),
]);

export const facultyContentReferences = mysqlTable("faculty_content_references", {
  id: int("id").autoincrement().primaryKey(),
  facultyId: int("faculty_id").notNull(),
  contentType: varchar("content_type", { length: 32 }).notNull(),
  contentId: int("content_id").notNull(),
  subjectId: int("subject_id"),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
}, (table) => [
  check("faculty_content_references_content_type_check", sql`${table.contentType} IN ('document', 'deck', 'form', 'material', 'quiz', 'practical_activity')`),
  unique("uq_fcr_faculty_type_content").on(table.facultyId, table.contentType, table.contentId),
  index("idx_faculty_content_reference_filter").on(table.facultyId, table.contentType, table.subjectId),
]);

export const facultyContentReferenceTaxonomies = mysqlTable("faculty_content_reference_taxonomies", {
  referenceId: int("reference_id").notNull(),
  taxonomyId: int("taxonomy_id").notNull(),
}, (table) => [
  primaryKey({ columns: [table.referenceId, table.taxonomyId] }),
  foreignKey({ name: "fk_fcrt_reference", columns: [table.referenceId], foreignColumns: [facultyContentReferences.id] }).onDelete("cascade"),
  foreignKey({ name: "fk_fcrt_taxonomy", columns: [table.taxonomyId], foreignColumns: [facultyContentTaxonomies.id] }).onDelete("restrict"),
  index("idx_faculty_content_reference_taxonomies_taxonomy").on(table.taxonomyId, table.referenceId),
]);

export const facultyContentCollections = mysqlTable("faculty_content_collections", {
  id: int("id").autoincrement().primaryKey(),
  facultyId: int("faculty_id").notNull(),
  ownerId: int("owner_id").notNull(),
  ownerRole: varchar("owner_role", { length: 24 }).notNull(),
  scope: varchar("scope", { length: 16 }).notNull(),
  subjectId: int("subject_id"),
  title: varchar("title", { length: 200 }).notNull(),
  description: varchar("description", { length: 2000 }),
  state: varchar("state", { length: 16 }).notNull().default("draft"),
  createdAt: datetime("created_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 6 }).notNull().default(sql`CURRENT_TIMESTAMP(6)`),
  publishedAt: datetime("published_at", { mode: "date", fsp: 6 }),
  archivedAt: datetime("archived_at", { mode: "date", fsp: 6 }),
}, (table) => [
  check("faculty_content_collections_owner_role_check", sql`${table.ownerRole} IN ('assistant', 'faculty_manager')`),
  check("faculty_content_collections_scope_check", sql`${table.scope} IN ('faculty', 'subject')`),
  check("faculty_content_collections_state_check", sql`${table.state} IN ('draft', 'published', 'archived')`),
  check("faculty_content_collections_scope_subject_check", sql`(${table.scope} = 'faculty' AND ${table.subjectId} IS NULL) OR (${table.scope} = 'subject' AND ${table.subjectId} IS NOT NULL)`),
  index("idx_faculty_content_collection_scope").on(table.facultyId, table.state, table.scope, table.subjectId, desc(table.updatedAt)),
]);

export const facultyContentCollectionItems = mysqlTable("faculty_content_collection_items", {
  collectionId: int("collection_id").notNull(),
  referenceId: int("reference_id").notNull(),
  position: int("position").notNull(),
}, (table) => [
  primaryKey({ columns: [table.collectionId, table.referenceId] }),
  foreignKey({ name: "fk_fcci_collection", columns: [table.collectionId], foreignColumns: [facultyContentCollections.id] }).onDelete("cascade"),
  foreignKey({ name: "fk_fcci_reference", columns: [table.referenceId], foreignColumns: [facultyContentReferences.id] }).onDelete("restrict"),
  unique("faculty_content_collection_items_collection_id_position_key").on(table.collectionId, table.position),
  check("faculty_content_collection_items_position_check", sql`${table.position} >= 0`),
  index("idx_faculty_content_collection_items_reference").on(table.referenceId, table.collectionId),
]);
