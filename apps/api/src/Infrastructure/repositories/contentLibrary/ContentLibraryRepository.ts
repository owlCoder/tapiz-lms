import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "../../db";
import { ErrCode, ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import type { TenantContext } from "../../tenancy/tenantContext";
import type { IContentLibraryRepository, ContentSource } from "../../../Domain/repositories/contentLibrary/IContentLibraryRepository";
import type { CollectionFilters, CollectionScope, CollectionState, ContentCollection, ContentReference, ContentReferenceFilters, ContentReferenceInput, ContentLibraryTaxonomy, ContentType, TaxonomyKind } from "../../../Domain/models/ContentLibrary";
import { facultyContentCollections, facultyContentCollectionItems, facultyContentReferenceTaxonomies, facultyContentReferences, facultyContentTaxonomies } from "../../db/schema/contentLibrary.schema";
import { mysqlRows, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";
import { mysqlDate, mysqlDateOrNull } from "../shared/mysqlDates";

type TaxonomyRow = { id: number; faculty_id: number; kind: TaxonomyKind; name: string; archived_at: Date | string | null; created_by: number; updated_by: number; created_at: Date | string; updated_at: Date | string };
type ReferenceRow = { id: number; faculty_id: number; content_type: ContentType; content_id: number; subject_id: number | null; taxonomy_ids: number[] };
type CollectionRow = { id: number; faculty_id: number; owner_id: number; owner_role: "assistant" | "faculty_manager"; scope: CollectionScope; subject_id: number | null; title: string; description: string | null; state: CollectionState; created_at: Date | string; updated_at: Date | string; published_at: Date | string | null; archived_at: Date | string | null };

export class ContentLibraryRepository implements IContentLibraryRepository {
  constructor(private readonly dbResolver: (tenant: TenantContext) => Db = getDb) {}

  async findSource(tenant: TenantContext, input: ContentReferenceInput): Promise<Result<ContentSource | null>> {
    try {
      const db = this.dbResolver(tenant);
      const facultyId = tenant.facultyId;
      if (facultyId === null) return Ok(null);
      let rows: unknown[];
      switch (input.contentType) {
        case "document": rows = mysqlRows<Record<string, unknown>>(await db.execute(sql`SELECT d.id, d.title, d.subject_id FROM documents d JOIN assistants a ON a.id = d.owner_assistant_id WHERE d.id = ${input.contentId} AND a.faculty_id = ${facultyId}`)); break;
        case "deck": rows = mysqlRows<Record<string, unknown>>(await db.execute(sql`SELECT d.id, d.title, d.subject_id FROM decks d JOIN assistants a ON a.id = d.owner_assistant_id WHERE d.id = ${input.contentId} AND a.faculty_id = ${facultyId}`)); break;
        case "form": rows = mysqlRows<Record<string, unknown>>(await db.execute(sql`SELECT f.id, f.title, f.subject_id FROM forms f JOIN assistants a ON a.id = f.assistant_id WHERE f.id = ${input.contentId} AND a.faculty_id = ${facultyId}`)); break;
        case "material": rows = mysqlRows<Record<string, unknown>>(await db.execute(sql`SELECT m.id, m.title, m.subject_id FROM materials m JOIN assistants a ON a.id = m.assistant_id WHERE m.id = ${input.contentId} AND a.faculty_id = ${facultyId}`)); break;
        case "quiz": rows = mysqlRows<Record<string, unknown>>(await db.execute(sql`SELECT q.id, q.title, q.subject_id FROM quizzes q JOIN assistants a ON a.id = q.assistant_id WHERE q.id = ${input.contentId} AND a.faculty_id = ${facultyId}`)); break;
        case "practical_activity": rows = mysqlRows<Record<string, unknown>>(await db.execute(sql`SELECT p.id, p.title, p.subject_id FROM practical_activities p JOIN assistants a ON a.id = p.assistant_id WHERE p.id = ${input.contentId} AND a.faculty_id = ${facultyId}`)); break;
      }
      const row = rows[0] as { id: number; title: string; subject_id: number | null } | undefined;
      return Ok(row ? { contentId: Number(row.id), title: row.title, subjectId: row.subject_id === null ? null : Number(row.subject_id) } : null);
    } catch (cause) {
      return ErrCodeFrom("INTERNAL_ERROR", cause);
    }
  }

  async findReference(tenant: TenantContext, input: ContentReferenceInput): Promise<Result<ContentReference | null>> {
    try {
      const row = await this.referenceRow(this.dbResolver(tenant), tenant.facultyId, input);
      if (!row) return Ok(null);
      const source = await this.findSource(tenant, input);
      if (!source.ok) return source;
      return source.value ? Ok({ id: Number(row.id), facultyId: Number(row.faculty_id), contentType: input.contentType, contentId: input.contentId, subjectId: row.subject_id === null ? null : Number(row.subject_id), title: source.value.title, taxonomyIds: row.taxonomy_ids.map(Number) }) : Ok(null);
    } catch (cause) {
      return ErrCodeFrom("INTERNAL_ERROR", cause);
    }
  }

  async upsertReference(tenant: TenantContext, input: ContentReferenceInput, subjectId: number | null): Promise<Result<ContentReference>> {
    try {
      const db = this.dbResolver(tenant);
      const row = await db.transaction(async (tx) => {
        await tx.insert(facultyContentReferences).values({ facultyId: tenant.facultyId!, contentType: input.contentType, contentId: input.contentId, subjectId }).onDuplicateKeyUpdate({ set: { subjectId, updatedAt: new Date() } });
        const [saved] = await tx.select().from(facultyContentReferences).where(and(eq(facultyContentReferences.facultyId, tenant.facultyId!), eq(facultyContentReferences.contentType, input.contentType), eq(facultyContentReferences.contentId, input.contentId))).limit(1);
        if (!saved) throw new Error("Content reference upsert did not persist");
        return saved;
      });
      return Ok({ id: Number(row.id), facultyId: Number(row.facultyId), contentType: row.contentType as ContentType, contentId: Number(row.contentId), subjectId: row.subjectId === null ? null : Number(row.subjectId), title: "", taxonomyIds: [] });
    } catch (cause) {
      return ErrCodeFrom("INTERNAL_ERROR", cause);
    }
  }

  async listReferences(tenant: TenantContext, filters: ContentReferenceFilters): Promise<Result<ContentReference[]>> {
    try {
      const db = this.dbResolver(tenant);
      const contentTypeFilter = filters.contentType === undefined ? sql`` : sql`AND r.content_type = ${filters.contentType}`;
      const contentIdFilter = filters.contentId === undefined ? sql`` : sql`AND r.content_id = ${filters.contentId}`;
      const subjectIdFilter = filters.subjectId === undefined ? sql`` : sql`AND r.subject_id = ${filters.subjectId}`;
      const taxonomyIdFilter = filters.taxonomyId === undefined
        ? sql``
        : sql`AND EXISTS (SELECT 1 FROM faculty_content_reference_taxonomies fcrt WHERE fcrt.reference_id = r.id AND fcrt.taxonomy_id = ${filters.taxonomyId})`;
      const rows = mysqlRows<ReferenceRow>(await db.execute(sql`SELECT r.id, r.faculty_id, r.content_type, r.content_id, r.subject_id, COALESCE((SELECT JSON_ARRAYAGG(rt.taxonomy_id) FROM faculty_content_reference_taxonomies rt WHERE rt.reference_id = r.id), JSON_ARRAY()) AS taxonomy_ids FROM faculty_content_references r WHERE r.faculty_id = ${tenant.facultyId} ${contentTypeFilter} ${contentIdFilter} ${subjectIdFilter} ${taxonomyIdFilter} ORDER BY r.content_type, r.content_id`));
      const hydrated = await this.hydrateReferences(tenant, rows);
      if (!hydrated.ok || !filters.search) return hydrated;
      const needle = filters.search.trim().toLocaleLowerCase();
      return Ok(hydrated.value.filter((reference) => reference.title.toLocaleLowerCase().includes(needle)));
    } catch (cause) {
      return ErrCodeFrom("INTERNAL_ERROR", cause);
    }
  }

  async replaceReferenceTaxonomies(tenant: TenantContext, input: ContentReferenceInput, taxonomyIds: number[]): Promise<Result<ContentReference | null>> {
    try {
      const db = this.dbResolver(tenant);
      const row = await this.referenceRow(db, tenant.facultyId, input);
      if (!row) return Ok(null);
      await db.transaction(async (tx) => {
        await tx.delete(facultyContentReferenceTaxonomies).where(eq(facultyContentReferenceTaxonomies.referenceId, row.id));
        for (const taxonomyId of taxonomyIds) await tx.insert(facultyContentReferenceTaxonomies).values({ referenceId: row.id, taxonomyId }).onDuplicateKeyUpdate({ set: { taxonomyId } });
      });
      return this.findReference(tenant, input);
    } catch (cause) {
      return ErrCodeFrom("INTERNAL_ERROR", cause);
    }
  }

  async listTaxonomies(tenant: TenantContext, includeArchived: boolean): Promise<Result<ContentLibraryTaxonomy[]>> {
    try {
      const rows = mysqlRows<TaxonomyRow>(await this.dbResolver(tenant).execute(sql`SELECT id, faculty_id, kind, name, archived_at, created_by, updated_by, created_at, updated_at FROM faculty_content_taxonomies WHERE faculty_id = ${tenant.facultyId} AND (${includeArchived} OR archived_at IS NULL) ORDER BY kind, lower(name), id`));
      return Ok(rows.map(mapTaxonomy));
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async createTaxonomy(input: { tenant: TenantContext; facultyId: number; kind: TaxonomyKind; name: string; actorId: number }): Promise<Result<ContentLibraryTaxonomy>> {
    try {
      const row = await insertAndReturn(this.dbResolver(input.tenant), facultyContentTaxonomies, { facultyId: input.facultyId, kind: input.kind, name: input.name, createdBy: input.actorId, updatedBy: input.actorId });
      return Ok(mapTaxonomy({ id: row.id, faculty_id: row.facultyId, kind: row.kind as TaxonomyKind, name: row.name, archived_at: row.archivedAt, created_by: row.createdBy, updated_by: row.updatedBy, created_at: row.createdAt, updated_at: row.updatedAt }));
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async renameTaxonomy(tenant: TenantContext, id: number, name: string, actorId: number): Promise<Result<ContentLibraryTaxonomy | null>> {
    try {
      const rows = await updateAndReturn(this.dbResolver(tenant), facultyContentTaxonomies, { name, updatedBy: actorId, updatedAt: new Date() }, and(eq(facultyContentTaxonomies.id, id), eq(facultyContentTaxonomies.facultyId, tenant.facultyId!), sql`${facultyContentTaxonomies.archivedAt} IS NULL`));
      const row = rows[0];
      return Ok(row ? mapTaxonomy({ id: row.id, faculty_id: row.facultyId, kind: row.kind as TaxonomyKind, name: row.name, archived_at: row.archivedAt, created_by: row.createdBy, updated_by: row.updatedBy, created_at: row.createdAt, updated_at: row.updatedAt }) : null);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async archiveTaxonomy(tenant: TenantContext, id: number, actorId: number): Promise<Result<ContentLibraryTaxonomy | null>> {
    try {
      const rows = await updateAndReturn(this.dbResolver(tenant), facultyContentTaxonomies, { archivedAt: new Date(), updatedBy: actorId, updatedAt: new Date() }, and(eq(facultyContentTaxonomies.id, id), eq(facultyContentTaxonomies.facultyId, tenant.facultyId!), sql`${facultyContentTaxonomies.archivedAt} IS NULL`));
      const row = rows[0];
      return Ok(row ? mapTaxonomy({ id: row.id, faculty_id: row.facultyId, kind: row.kind as TaxonomyKind, name: row.name, archived_at: row.archivedAt, created_by: row.createdBy, updated_by: row.updatedBy, created_at: row.createdAt, updated_at: row.updatedAt }) : null);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async taxonomyIdsInFaculty(tenant: TenantContext, ids: number[]): Promise<Result<{ id: number; archivedAt: Date | null }[]>> {
    if (ids.length === 0) return Ok([]);
    try {
      const rows = await this.dbResolver(tenant).select({ id: facultyContentTaxonomies.id, archivedAt: facultyContentTaxonomies.archivedAt }).from(facultyContentTaxonomies).where(and(eq(facultyContentTaxonomies.facultyId, tenant.facultyId!), inArray(facultyContentTaxonomies.id, ids)));
      return Ok(rows.map((row) => ({ id: Number(row.id), archivedAt: row.archivedAt })));
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async listCollections(tenant: TenantContext, filters: CollectionFilters): Promise<Result<ContentCollection[]>> {
    try {
      const stateFilter = filters.state === undefined ? sql`` : sql`AND c.state = ${filters.state}`;
      const scopeFilter = filters.scope === undefined ? sql`` : sql`AND c.scope = ${filters.scope}`;
      const subjectIdFilter = filters.subjectId === undefined ? sql`` : sql`AND c.subject_id = ${filters.subjectId}`;
      const searchFilter = !filters.search ? sql`` : sql`AND LOWER(c.title) LIKE ${`%${filters.search.toLocaleLowerCase()}%`}`;
      const contentTypeFilter = filters.contentType === undefined
        ? sql``
        : sql`AND EXISTS (SELECT 1 FROM faculty_content_collection_items ci JOIN faculty_content_references r ON r.id = ci.reference_id WHERE ci.collection_id = c.id AND r.content_type = ${filters.contentType})`;
      const taxonomyIdFilter = filters.taxonomyId === undefined
        ? sql``
        : sql`AND EXISTS (SELECT 1 FROM faculty_content_collection_items ci JOIN faculty_content_reference_taxonomies rt ON rt.reference_id = ci.reference_id WHERE ci.collection_id = c.id AND rt.taxonomy_id = ${filters.taxonomyId})`;
      const rows = mysqlRows<CollectionRow>(await this.dbResolver(tenant).execute(sql`SELECT c.id, c.faculty_id, c.owner_id, c.owner_role, c.scope, c.subject_id, c.title, c.description, c.state, c.created_at, c.updated_at, c.published_at, c.archived_at FROM faculty_content_collections c WHERE c.faculty_id = ${tenant.facultyId} ${stateFilter} ${scopeFilter} ${subjectIdFilter} ${searchFilter} ${contentTypeFilter} ${taxonomyIdFilter} ORDER BY c.updated_at DESC, c.id DESC`));
      return this.hydrateCollections(tenant, rows);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async getCollection(tenant: TenantContext, id: number): Promise<Result<ContentCollection | null>> {
    try {
      const rows = mysqlRows<CollectionRow>(await this.dbResolver(tenant).execute(sql`SELECT id, faculty_id, owner_id, owner_role, scope, subject_id, title, description, state, created_at, updated_at, published_at, archived_at FROM faculty_content_collections WHERE id = ${id} AND faculty_id = ${tenant.facultyId}`));
      if (!rows[0]) return Ok(null);
      return this.hydrateCollections(tenant, rows).then((result) => result.ok ? Ok(result.value[0] ?? null) : result);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async createCollection(input: { tenant: TenantContext; facultyId: number; ownerId: number; ownerRole: "assistant" | "faculty_manager"; scope: CollectionScope; subjectId: number | null; title: string; description: string | null }): Promise<Result<ContentCollection>> {
    try {
      const row = await insertAndReturn(this.dbResolver(input.tenant), facultyContentCollections, { facultyId: input.facultyId, ownerId: input.ownerId, ownerRole: input.ownerRole, scope: input.scope, subjectId: input.subjectId, title: input.title, description: input.description });
      const result = await this.getCollection(input.tenant, Number(row.id));
      return result.ok && result.value ? Ok(result.value) : result.ok ? ErrCode("RESOURCE_NOT_FOUND") : result;
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async updateCollection(tenant: TenantContext, id: number, patch: { title?: string; description?: string | null }): Promise<Result<ContentCollection | null>> {
    try {
      const rows = await updateAndReturn(this.dbResolver(tenant), facultyContentCollections, { ...(patch.title === undefined ? {} : { title: patch.title }), ...(patch.description === undefined ? {} : { description: patch.description }), updatedAt: new Date() }, and(eq(facultyContentCollections.id, id), eq(facultyContentCollections.facultyId, tenant.facultyId!), eq(facultyContentCollections.state, "draft")));
      if (!rows[0]) return Ok(null);
      return this.getCollection(tenant, id);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async replaceCollectionReferences(tenant: TenantContext, id: number, references: ContentReferenceInput[]): Promise<Result<ContentCollection | null>> {
    try {
      const db = this.dbResolver(tenant);
      const collection = mysqlRows<{ id: number }>(await db.execute(sql`SELECT id FROM faculty_content_collections WHERE id = ${id} AND faculty_id = ${tenant.facultyId} AND state = 'draft'`))[0];
      if (!collection) return Ok(null);
      await db.transaction(async (tx) => {
        await tx.delete(facultyContentCollectionItems).where(eq(facultyContentCollectionItems.collectionId, id));
        for (const [position, reference] of references.entries()) {
          const referenceRow = mysqlRows<{ id: number }>(await tx.execute(sql`SELECT id FROM faculty_content_references WHERE faculty_id = ${tenant.facultyId} AND content_type = ${reference.contentType} AND content_id = ${reference.contentId}`))[0];
          if (referenceRow) await tx.insert(facultyContentCollectionItems).values({ collectionId: id, referenceId: referenceRow.id, position });
        }
      });
      return this.getCollection(tenant, id);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async transitionCollection(tenant: TenantContext, id: number, state: CollectionState, at: Date): Promise<Result<ContentCollection | null>> {
    try {
      const rows = await updateAndReturn(this.dbResolver(tenant), facultyContentCollections, { state, publishedAt: state === "published" ? at : undefined, archivedAt: state === "archived" ? at : undefined, updatedAt: new Date() }, and(eq(facultyContentCollections.id, id), eq(facultyContentCollections.facultyId, tenant.facultyId!)));
      return rows[0] ? this.getCollection(tenant, id) : Ok(null);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  private async referenceRow(db: Db, facultyId: number | null, input: ContentReferenceInput): Promise<ReferenceRow | null> {
    if (facultyId === null) return null;
    const rows = mysqlRows<ReferenceRow>(await db.execute(sql`SELECT r.id, r.faculty_id, r.content_type, r.content_id, r.subject_id, COALESCE((SELECT JSON_ARRAYAGG(rt.taxonomy_id) FROM faculty_content_reference_taxonomies rt WHERE rt.reference_id = r.id), JSON_ARRAY()) AS taxonomy_ids FROM faculty_content_references r WHERE r.faculty_id = ${facultyId} AND r.content_type = ${input.contentType} AND r.content_id = ${input.contentId}`));
    return rows[0] ?? null;
  }

  private async hydrateReferences(tenant: TenantContext, rows: ReferenceRow[]): Promise<Result<ContentReference[]>> {
    const values: ContentReference[] = [];
    for (const row of rows) {
      const source = await this.findSource(tenant, { contentType: row.content_type, contentId: Number(row.content_id) });
      if (source.ok && source.value) values.push({ id: Number(row.id), facultyId: Number(row.faculty_id), contentType: row.content_type, contentId: Number(row.content_id), subjectId: row.subject_id === null ? null : Number(row.subject_id), title: source.value.title, taxonomyIds: row.taxonomy_ids.map(Number) });
    }
    return Ok(values);
  }

  private async hydrateCollections(tenant: TenantContext, rows: CollectionRow[]): Promise<Result<ContentCollection[]>> {
    const values: ContentCollection[] = [];
    for (const row of rows) {
      const items = mysqlRows<ReferenceRow>(await this.dbResolver(tenant).execute(sql`SELECT r.id, r.faculty_id, r.content_type, r.content_id, r.subject_id, COALESCE((SELECT JSON_ARRAYAGG(rt.taxonomy_id) FROM faculty_content_reference_taxonomies rt WHERE rt.reference_id = r.id), JSON_ARRAY()) AS taxonomy_ids FROM faculty_content_collection_items ci JOIN faculty_content_references r ON r.id = ci.reference_id WHERE ci.collection_id = ${row.id} ORDER BY ci.position`));
      const hydrated = await this.hydrateReferences(tenant, items);
      if (!hydrated.ok) return hydrated;
      values.push({ id: Number(row.id), facultyId: Number(row.faculty_id), ownerId: Number(row.owner_id), ownerRole: row.owner_role, scope: row.scope, subjectId: row.subject_id === null ? null : Number(row.subject_id), title: row.title, description: row.description, state: row.state, references: hydrated.value, createdAt: mysqlDate(row.created_at), updatedAt: mysqlDate(row.updated_at), publishedAt: mysqlDateOrNull(row.published_at), archivedAt: mysqlDateOrNull(row.archived_at) });
    }
    return Ok(values);
  }
}

function mapTaxonomy(row: TaxonomyRow): ContentLibraryTaxonomy {
  return { id: Number(row.id), facultyId: Number(row.faculty_id), kind: row.kind, name: row.name, archivedAt: mysqlDateOrNull(row.archived_at), createdBy: Number(row.created_by), updatedBy: Number(row.updated_by), createdAt: mysqlDate(row.created_at), updatedAt: mysqlDate(row.updated_at) };
}
