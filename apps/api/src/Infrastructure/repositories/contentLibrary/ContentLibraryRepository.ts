import { sql } from "drizzle-orm";
import { getDb, type Db } from "../../db";
import { ErrCode, ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import type { TenantContext } from "../../tenancy/tenantContext";
import type { IContentLibraryRepository, ContentSource } from "../../../Domain/repositories/contentLibrary/IContentLibraryRepository";
import type { CollectionFilters, CollectionScope, CollectionState, ContentCollection, ContentReference, ContentReferenceFilters, ContentReferenceInput, ContentLibraryTaxonomy, ContentType, TaxonomyKind } from "../../../Domain/models/ContentLibrary";

type TaxonomyRow = { id: number; faculty_id: number; kind: TaxonomyKind; name: string; archived_at: Date | null; created_by: number; updated_by: number; created_at: Date; updated_at: Date };
type ReferenceRow = { id: number; faculty_id: number; content_type: ContentType; content_id: number; subject_id: number | null; taxonomy_ids: number[] };
type CollectionRow = { id: number; faculty_id: number; owner_id: number; owner_role: "assistant" | "faculty_manager"; scope: CollectionScope; subject_id: number | null; title: string; description: string | null; state: CollectionState; created_at: Date; updated_at: Date; published_at: Date | null; archived_at: Date | null };

export class ContentLibraryRepository implements IContentLibraryRepository {
  constructor(private readonly dbResolver: (tenant: TenantContext) => Db = getDb) {}

  async findSource(tenant: TenantContext, input: ContentReferenceInput): Promise<Result<ContentSource | null>> {
    try {
      const db = this.dbResolver(tenant);
      const facultyId = tenant.facultyId;
      if (facultyId === null) return Ok(null);
      let rows: unknown[];
      switch (input.contentType) {
        case "document": rows = (await db.execute(sql`SELECT d.id, d.title, d.subject_id FROM documents d JOIN assistants a ON a.id = d.owner_assistant_id WHERE d.id = ${input.contentId} AND a."facultyId" = ${facultyId}`)).rows; break;
        case "deck": rows = (await db.execute(sql`SELECT d.id, d.title, d.subject_id FROM decks d JOIN assistants a ON a.id = d.owner_assistant_id WHERE d.id = ${input.contentId} AND a."facultyId" = ${facultyId}`)).rows; break;
        case "form": rows = (await db.execute(sql`SELECT f.id, f.title, f.subject_id FROM forms f JOIN assistants a ON a.id = f."assistant_id" WHERE f.id = ${input.contentId} AND a."facultyId" = ${facultyId}`)).rows; break;
        case "material": rows = (await db.execute(sql`SELECT m.id, m.title, m.subject_id FROM materials m JOIN assistants a ON a.id = m.assistant_id WHERE m.id = ${input.contentId} AND a."facultyId" = ${facultyId}`)).rows; break;
        case "quiz": rows = (await db.execute(sql`SELECT q.id, q.title, q.subject_id FROM quizzes q JOIN assistants a ON a.id = q.assistant_id WHERE q.id = ${input.contentId} AND a."facultyId" = ${facultyId}`)).rows; break;
        case "practical_activity": rows = (await db.execute(sql`SELECT p.id, p.title, p.subject_id FROM practical_activities p JOIN assistants a ON a.id = p.assistant_id WHERE p.id = ${input.contentId} AND a."facultyId" = ${facultyId}`)).rows; break;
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
      const result = await db.execute(sql`INSERT INTO faculty_content_references (faculty_id, content_type, content_id, subject_id) VALUES (${tenant.facultyId}, ${input.contentType}, ${input.contentId}, ${subjectId}) ON CONFLICT (faculty_id, content_type, content_id) DO UPDATE SET subject_id = EXCLUDED.subject_id, updated_at = now() RETURNING id, faculty_id, content_type, content_id, subject_id`);
      const row = result.rows[0] as { id: number; faculty_id: number; content_type: ContentType; content_id: number; subject_id: number | null };
      return Ok({ id: Number(row.id), facultyId: Number(row.faculty_id), contentType: row.content_type, contentId: Number(row.content_id), subjectId: row.subject_id === null ? null : Number(row.subject_id), title: "", taxonomyIds: [] });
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
      const rows = (await db.execute(sql`SELECT r.id, r.faculty_id, r.content_type, r.content_id, r.subject_id, COALESCE(array_agg(rt.taxonomy_id) FILTER (WHERE rt.taxonomy_id IS NOT NULL), ARRAY[]::integer[]) AS taxonomy_ids FROM faculty_content_references r LEFT JOIN faculty_content_reference_taxonomies rt ON rt.reference_id = r.id WHERE r.faculty_id = ${tenant.facultyId} ${contentTypeFilter} ${contentIdFilter} ${subjectIdFilter} ${taxonomyIdFilter} GROUP BY r.id ORDER BY r.content_type, r.content_id`)).rows as ReferenceRow[];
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
        await tx.execute(sql`DELETE FROM faculty_content_reference_taxonomies WHERE reference_id = ${row.id}`);
        for (const taxonomyId of taxonomyIds) await tx.execute(sql`INSERT INTO faculty_content_reference_taxonomies (reference_id, taxonomy_id) VALUES (${row.id}, ${taxonomyId}) ON CONFLICT DO NOTHING`);
      });
      return this.findReference(tenant, input);
    } catch (cause) {
      return ErrCodeFrom("INTERNAL_ERROR", cause);
    }
  }

  async listTaxonomies(tenant: TenantContext, includeArchived: boolean): Promise<Result<ContentLibraryTaxonomy[]>> {
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`SELECT id, faculty_id, kind, name, archived_at, created_by, updated_by, created_at, updated_at FROM faculty_content_taxonomies WHERE faculty_id = ${tenant.facultyId} AND (${includeArchived} OR archived_at IS NULL) ORDER BY kind, lower(name), id`)).rows as TaxonomyRow[];
      return Ok(rows.map(mapTaxonomy));
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async createTaxonomy(input: { tenant: TenantContext; facultyId: number; kind: TaxonomyKind; name: string; actorId: number }): Promise<Result<ContentLibraryTaxonomy>> {
    try {
      const row = (await this.dbResolver(input.tenant).execute(sql`INSERT INTO faculty_content_taxonomies (faculty_id, kind, name, created_by, updated_by) VALUES (${input.facultyId}, ${input.kind}, ${input.name}, ${input.actorId}, ${input.actorId}) RETURNING id, faculty_id, kind, name, archived_at, created_by, updated_by, created_at, updated_at`)).rows[0] as TaxonomyRow;
      return Ok(mapTaxonomy(row));
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async renameTaxonomy(tenant: TenantContext, id: number, name: string, actorId: number): Promise<Result<ContentLibraryTaxonomy | null>> {
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`UPDATE faculty_content_taxonomies SET name = ${name}, updated_by = ${actorId}, updated_at = now() WHERE id = ${id} AND faculty_id = ${tenant.facultyId} AND archived_at IS NULL RETURNING id, faculty_id, kind, name, archived_at, created_by, updated_by, created_at, updated_at`)).rows as TaxonomyRow[];
      return Ok(rows[0] ? mapTaxonomy(rows[0]) : null);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async archiveTaxonomy(tenant: TenantContext, id: number, actorId: number): Promise<Result<ContentLibraryTaxonomy | null>> {
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`UPDATE faculty_content_taxonomies SET archived_at = now(), updated_by = ${actorId}, updated_at = now() WHERE id = ${id} AND faculty_id = ${tenant.facultyId} AND archived_at IS NULL RETURNING id, faculty_id, kind, name, archived_at, created_by, updated_by, created_at, updated_at`)).rows as TaxonomyRow[];
      return Ok(rows[0] ? mapTaxonomy(rows[0]) : null);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async taxonomyIdsInFaculty(tenant: TenantContext, ids: number[]): Promise<Result<{ id: number; archivedAt: Date | null }[]>> {
    if (ids.length === 0) return Ok([]);
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`SELECT id, archived_at FROM faculty_content_taxonomies WHERE faculty_id = ${tenant.facultyId} AND id = ANY(${sql.param(ids)}::int[])`)).rows as Array<{ id: number; archived_at: Date | null }>;
      return Ok(rows.map((row) => ({ id: Number(row.id), archivedAt: row.archived_at })));
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async listCollections(tenant: TenantContext, filters: CollectionFilters): Promise<Result<ContentCollection[]>> {
    try {
      const stateFilter = filters.state === undefined ? sql`` : sql`AND c.state = ${filters.state}`;
      const scopeFilter = filters.scope === undefined ? sql`` : sql`AND c.scope = ${filters.scope}`;
      const subjectIdFilter = filters.subjectId === undefined ? sql`` : sql`AND c.subject_id = ${filters.subjectId}`;
      const searchFilter = !filters.search ? sql`` : sql`AND c.title ILIKE ${`%${filters.search}%`}`;
      const contentTypeFilter = filters.contentType === undefined
        ? sql``
        : sql`AND EXISTS (SELECT 1 FROM faculty_content_collection_items ci JOIN faculty_content_references r ON r.id = ci.reference_id WHERE ci.collection_id = c.id AND r.content_type = ${filters.contentType})`;
      const taxonomyIdFilter = filters.taxonomyId === undefined
        ? sql``
        : sql`AND EXISTS (SELECT 1 FROM faculty_content_collection_items ci JOIN faculty_content_reference_taxonomies rt ON rt.reference_id = ci.reference_id WHERE ci.collection_id = c.id AND rt.taxonomy_id = ${filters.taxonomyId})`;
      const rows = (await this.dbResolver(tenant).execute(sql`SELECT c.id, c.faculty_id, c.owner_id, c.owner_role, c.scope, c.subject_id, c.title, c.description, c.state, c.created_at, c.updated_at, c.published_at, c.archived_at FROM faculty_content_collections c WHERE c.faculty_id = ${tenant.facultyId} ${stateFilter} ${scopeFilter} ${subjectIdFilter} ${searchFilter} ${contentTypeFilter} ${taxonomyIdFilter} ORDER BY c.updated_at DESC, c.id DESC`)).rows as CollectionRow[];
      return this.hydrateCollections(tenant, rows);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async getCollection(tenant: TenantContext, id: number): Promise<Result<ContentCollection | null>> {
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`SELECT id, faculty_id, owner_id, owner_role, scope, subject_id, title, description, state, created_at, updated_at, published_at, archived_at FROM faculty_content_collections WHERE id = ${id} AND faculty_id = ${tenant.facultyId}`)).rows as CollectionRow[];
      if (!rows[0]) return Ok(null);
      return this.hydrateCollections(tenant, rows).then((result) => result.ok ? Ok(result.value[0] ?? null) : result);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async createCollection(input: { tenant: TenantContext; facultyId: number; ownerId: number; ownerRole: "assistant" | "faculty_manager"; scope: CollectionScope; subjectId: number | null; title: string; description: string | null }): Promise<Result<ContentCollection>> {
    try {
      const row = (await this.dbResolver(input.tenant).execute(sql`INSERT INTO faculty_content_collections (faculty_id, owner_id, owner_role, scope, subject_id, title, description) VALUES (${input.facultyId}, ${input.ownerId}, ${input.ownerRole}, ${input.scope}, ${input.subjectId}, ${input.title}, ${input.description}) RETURNING id`)).rows[0] as { id: number };
      const result = await this.getCollection(input.tenant, Number(row.id));
      return result.ok && result.value ? Ok(result.value) : result.ok ? ErrCode("RESOURCE_NOT_FOUND") : result;
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async updateCollection(tenant: TenantContext, id: number, patch: { title?: string; description?: string | null }): Promise<Result<ContentCollection | null>> {
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`UPDATE faculty_content_collections SET title = COALESCE(${patch.title ?? null}, title), description = CASE WHEN ${patch.description === undefined} THEN description ELSE ${patch.description ?? null} END, updated_at = now() WHERE id = ${id} AND faculty_id = ${tenant.facultyId} AND state = 'draft' RETURNING id`)).rows as Array<{ id: number }>;
      if (!rows[0]) return Ok(null);
      return this.getCollection(tenant, id);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async replaceCollectionReferences(tenant: TenantContext, id: number, references: ContentReferenceInput[]): Promise<Result<ContentCollection | null>> {
    try {
      const db = this.dbResolver(tenant);
      const collection = (await db.execute(sql`SELECT id FROM faculty_content_collections WHERE id = ${id} AND faculty_id = ${tenant.facultyId} AND state = 'draft'`)).rows[0] as { id: number } | undefined;
      if (!collection) return Ok(null);
      await db.transaction(async (tx) => {
        await tx.execute(sql`DELETE FROM faculty_content_collection_items WHERE collection_id = ${id}`);
        for (const [position, reference] of references.entries()) {
          const referenceRow = (await tx.execute(sql`SELECT id FROM faculty_content_references WHERE faculty_id = ${tenant.facultyId} AND content_type = ${reference.contentType} AND content_id = ${reference.contentId}`)).rows[0] as { id: number } | undefined;
          if (referenceRow) await tx.execute(sql`INSERT INTO faculty_content_collection_items (collection_id, reference_id, position) VALUES (${id}, ${referenceRow.id}, ${position})`);
        }
      });
      return this.getCollection(tenant, id);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  async transitionCollection(tenant: TenantContext, id: number, state: CollectionState, at: Date): Promise<Result<ContentCollection | null>> {
    try {
      const rows = (await this.dbResolver(tenant).execute(sql`UPDATE faculty_content_collections SET state = ${state}, published_at = CASE WHEN ${state} = 'published' THEN ${at} ELSE published_at END, archived_at = CASE WHEN ${state} = 'archived' THEN ${at} ELSE archived_at END, updated_at = now() WHERE id = ${id} AND faculty_id = ${tenant.facultyId} RETURNING id`)).rows as Array<{ id: number }>;
      return rows[0] ? this.getCollection(tenant, id) : Ok(null);
    } catch (cause) { return ErrCodeFrom("INTERNAL_ERROR", cause); }
  }

  private async referenceRow(db: Db, facultyId: number | null, input: ContentReferenceInput): Promise<ReferenceRow | null> {
    if (facultyId === null) return null;
    const rows = (await db.execute(sql`SELECT r.id, r.faculty_id, r.content_type, r.content_id, r.subject_id, COALESCE(array_agg(rt.taxonomy_id) FILTER (WHERE rt.taxonomy_id IS NOT NULL), ARRAY[]::integer[]) AS taxonomy_ids FROM faculty_content_references r LEFT JOIN faculty_content_reference_taxonomies rt ON rt.reference_id = r.id WHERE r.faculty_id = ${facultyId} AND r.content_type = ${input.contentType} AND r.content_id = ${input.contentId} GROUP BY r.id`)).rows as ReferenceRow[];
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
      const items = (await this.dbResolver(tenant).execute(sql`SELECT r.id, r.faculty_id, r.content_type, r.content_id, r.subject_id, COALESCE(array_agg(rt.taxonomy_id) FILTER (WHERE rt.taxonomy_id IS NOT NULL), ARRAY[]::integer[]) AS taxonomy_ids FROM faculty_content_collection_items ci JOIN faculty_content_references r ON r.id = ci.reference_id LEFT JOIN faculty_content_reference_taxonomies rt ON rt.reference_id = r.id WHERE ci.collection_id = ${row.id} GROUP BY ci.position, r.id ORDER BY ci.position`)).rows as ReferenceRow[];
      const hydrated = await this.hydrateReferences(tenant, items);
      if (!hydrated.ok) return hydrated;
      values.push({ id: Number(row.id), facultyId: Number(row.faculty_id), ownerId: Number(row.owner_id), ownerRole: row.owner_role, scope: row.scope, subjectId: row.subject_id === null ? null : Number(row.subject_id), title: row.title, description: row.description, state: row.state, references: hydrated.value, createdAt: row.created_at, updatedAt: row.updated_at, publishedAt: row.published_at, archivedAt: row.archived_at });
    }
    return Ok(values);
  }
}

function mapTaxonomy(row: TaxonomyRow): ContentLibraryTaxonomy {
  return { id: Number(row.id), facultyId: Number(row.faculty_id), kind: row.kind, name: row.name, archivedAt: row.archived_at, createdBy: Number(row.created_by), updatedBy: Number(row.updated_by), createdAt: row.created_at, updatedAt: row.updated_at };
}