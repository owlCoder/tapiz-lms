import { ErrCode, Ok, type Result } from "../../../shared/result";
import { canTransitionCollectionState, dedupeContentReferences, type CollectionFilters, type ContentCollection, type ContentLibraryActor, type ContentLibraryTaxonomy, type ContentReference, type ContentReferenceFilters, type ContentReferenceInput, type CollectionScope, type TaxonomyKind } from "../../../Domain/models/ContentLibrary";
import type { IContentLibraryRepository } from "../../../Domain/repositories/contentLibrary/IContentLibraryRepository";
import type { IContentLibraryService } from "../../../Domain/services/contentLibrary/IContentLibraryService";

export class ContentLibraryService implements IContentLibraryService {
  constructor(private readonly repository: IContentLibraryRepository) {}

  async listTaxonomies(actor: ContentLibraryActor, includeArchived: boolean): Promise<Result<ContentLibraryTaxonomy[]>> {
    const access = this.requireReader(actor);
    return access.ok ? this.repository.listTaxonomies(actor.tenant, includeArchived) : access;
  }

  async createTaxonomy(actor: ContentLibraryActor, input: { kind: TaxonomyKind; name: string }): Promise<Result<ContentLibraryTaxonomy>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const name = normalizeName(input.name);
    if (!name) return ErrCode("VALIDATION_ERROR");
    return this.repository.createTaxonomy({ tenant: actor.tenant, facultyId: actor.tenant.facultyId!, kind: input.kind, name, actorId: actor.id });
  }

  async renameTaxonomy(actor: ContentLibraryActor, id: number, name: string): Promise<Result<ContentLibraryTaxonomy>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const normalized = normalizeName(name);
    if (!normalized) return ErrCode("VALIDATION_ERROR");
    const result = await this.repository.renameTaxonomy(actor.tenant, id, normalized, actor.id);
    return requireValue(result);
  }

  async archiveTaxonomy(actor: ContentLibraryActor, id: number): Promise<Result<ContentLibraryTaxonomy>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const result = await this.repository.archiveTaxonomy(actor.tenant, id, actor.id);
    return requireValue(result);
  }

  async listReferences(actor: ContentLibraryActor, filters: ContentReferenceFilters): Promise<Result<ContentReference[]>> {
    const access = this.requireEditor(actor);
    return access.ok ? this.repository.listReferences(actor.tenant, filters) : access;
  }

  async setReferenceTaxonomies(actor: ContentLibraryActor, input: ContentReferenceInput, taxonomyIds: number[]): Promise<Result<ContentReference>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const source = await this.repository.findSource(actor.tenant, input);
    if (!source.ok) return source;
    if (!source.value) return ErrCode("RESOURCE_NOT_FOUND");
    const ids = [...new Set(taxonomyIds)];
    const taxonomyRows = await this.repository.taxonomyIdsInFaculty(actor.tenant, ids);
    if (!taxonomyRows.ok) return taxonomyRows;
    if (taxonomyRows.value.length !== ids.length || taxonomyRows.value.some((row) => row.archivedAt !== null)) return ErrCode("ACCESS_DENIED");
    const reference = await this.repository.upsertReference(actor.tenant, input, source.value.subjectId);
    if (!reference.ok) return reference;
    const updated = await this.repository.replaceReferenceTaxonomies(actor.tenant, input, ids);
    return requireValue(updated);
  }

  async listCollections(actor: ContentLibraryActor, filters: CollectionFilters): Promise<Result<ContentCollection[]>> {
    const access = this.requireReader(actor);
    if (!access.ok) return access;
    const result = await this.repository.listCollections(actor.tenant, filters);
    if (!result.ok) return result;
    return Ok(result.value.filter((collection) => collection.state === "published" || (actor.role === "assistant" && collection.ownerId === actor.id)));
  }

  async getCollection(actor: ContentLibraryActor, id: number): Promise<Result<ContentCollection>> {
    const access = this.requireReader(actor);
    if (!access.ok) return access;
    const result = await this.repository.getCollection(actor.tenant, id);
    if (!result.ok) return result;
    if (!result.value) return ErrCode("RESOURCE_NOT_FOUND");
    if (result.value.state !== "published" && (actor.role !== "assistant" || result.value.ownerId !== actor.id)) {
      return ErrCode("RESOURCE_NOT_FOUND");
    }
    return Ok(result.value);
  }

  async createCollection(actor: ContentLibraryActor, input: { scope: CollectionScope; subjectId: number | null; title: string; description: string | null; references: ContentReferenceInput[] }): Promise<Result<ContentCollection>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const title = normalizeName(input.title);
    if (!title || (input.scope === "subject" && input.subjectId === null) || (input.scope === "faculty" && input.subjectId !== null)) return ErrCode("VALIDATION_ERROR");
    const references = dedupeContentReferences(input.references);
    const validated = await this.validateReferences(actor, references, input.subjectId);
    if (!validated.ok) return validated;
    const referencesReady = await this.ensureReferences(actor, references);
    if (!referencesReady.ok) return referencesReady;
    const collection = await this.repository.createCollection({ tenant: actor.tenant, facultyId: actor.tenant.facultyId!, ownerId: actor.id, ownerRole: "assistant", scope: input.scope, subjectId: input.subjectId, title, description: input.description });
    if (!collection.ok) return collection;
    return requireValue(await this.repository.replaceCollectionReferences(actor.tenant, collection.value.id, references));
  }

  async updateCollection(actor: ContentLibraryActor, id: number, patch: { title?: string; description?: string | null }): Promise<Result<ContentCollection>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const current = await this.repository.getCollection(actor.tenant, id);
    if (!current.ok) return current;
    if (!current.value) return ErrCode("RESOURCE_NOT_FOUND");
    if (current.value.state !== "draft") return ErrCode("INVALID_REQUEST");
    if (current.value.ownerId !== actor.id) return ErrCode("ACCESS_DENIED");
    const normalizedPatch = patch.title === undefined ? patch : { ...patch, title: normalizeName(patch.title) };
    if (normalizedPatch.title === "") return ErrCode("VALIDATION_ERROR");
    const updated = await this.repository.updateCollection(actor.tenant, id, normalizedPatch);
    return requireValue(updated);
  }

  async replaceCollectionReferences(actor: ContentLibraryActor, id: number, references: ContentReferenceInput[]): Promise<Result<ContentCollection>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const current = await this.repository.getCollection(actor.tenant, id);
    if (!current.ok) return current;
    if (!current.value) return ErrCode("RESOURCE_NOT_FOUND");
    if (current.value.state !== "draft") return ErrCode("INVALID_REQUEST");
    if (current.value.ownerId !== actor.id) return ErrCode("ACCESS_DENIED");
    const deduped = dedupeContentReferences(references);
    const validated = await this.validateReferences(actor, deduped, current.value.subjectId);
    if (!validated.ok) return validated;
    const referencesReady = await this.ensureReferences(actor, deduped);
    if (!referencesReady.ok) return referencesReady;
    const updated = await this.repository.replaceCollectionReferences(actor.tenant, id, deduped);
    return requireValue(updated);
  }

  async publishCollection(actor: ContentLibraryActor, id: number): Promise<Result<ContentCollection>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const current = await this.repository.getCollection(actor.tenant, id);
    if (!current.ok) return current;
    if (!current.value) return ErrCode("RESOURCE_NOT_FOUND");
    if (current.value.ownerId !== actor.id) return ErrCode("ACCESS_DENIED");
    if (!canTransitionCollectionState(current.value.state, "published") || current.value.references.length === 0) return ErrCode("INVALID_REQUEST");
    const validated = await this.validateReferences(actor, current.value.references, current.value.subjectId);
    if (!validated.ok) return validated;
    return this.transition(actor, id, "published");
  }

  async archiveCollection(actor: ContentLibraryActor, id: number): Promise<Result<ContentCollection>> {
    const access = this.requireEditor(actor);
    if (!access.ok) return access;
    const current = await this.repository.getCollection(actor.tenant, id);
    if (!current.ok) return current;
    if (!current.value) return ErrCode("RESOURCE_NOT_FOUND");
    if (current.value.ownerId !== actor.id) return ErrCode("ACCESS_DENIED");
    if (!canTransitionCollectionState(current.value.state, "archived")) return ErrCode("INVALID_REQUEST");
    return this.transition(actor, id, "archived");
  }

  private async transition(actor: ContentLibraryActor, id: number, state: "published" | "archived"): Promise<Result<ContentCollection>> {
    const result = await this.repository.transitionCollection(actor.tenant, id, state, new Date());
    return requireValue(result);
  }

  private async validateReferences(actor: ContentLibraryActor, references: ContentReferenceInput[], subjectId: number | null): Promise<Result<true>> {
    for (const reference of references) {
      const source = await this.repository.findSource(actor.tenant, reference);
      if (!source.ok) return source;
      if (!source.value || (subjectId !== null && source.value.subjectId !== subjectId)) return ErrCode("RESOURCE_NOT_FOUND");
    }
    return Ok(true);
  }

  private async ensureReferences(actor: ContentLibraryActor, references: ContentReferenceInput[]): Promise<Result<true>> {
    for (const reference of references) {
      const source = await this.repository.findSource(actor.tenant, reference);
      if (!source.ok) return source;
      if (!source.value) return ErrCode("RESOURCE_NOT_FOUND");
      const upserted = await this.repository.upsertReference(actor.tenant, reference, source.value.subjectId);
      if (!upserted.ok) return upserted;
    }
    return Ok(true);
  }

  private requireReader(actor: ContentLibraryActor): Result<true> {
    if (actor.tenant.facultyId === null) return ErrCode("NO_FACULTY_ASSIGNED");
    return actor.role === "assistant" || actor.role === "student" ? Ok(true) : ErrCode("ACCESS_DENIED");
  }

  private requireEditor(actor: ContentLibraryActor): Result<true> {
    if (actor.tenant.facultyId === null) return ErrCode("NO_FACULTY_ASSIGNED");
    return actor.role === "assistant" ? Ok(true) : ErrCode("ACCESS_DENIED");
  }
}

function requireValue<T>(result: Result<T | null>): Result<T> {
  return result.ok ? (result.value === null ? ErrCode("RESOURCE_NOT_FOUND") : Ok(result.value)) : result;
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}
