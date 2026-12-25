import type { CollectionFilters, CollectionScope, ContentCollection, ContentReference, ContentReferenceFilters, ContentReferenceInput, ContentLibraryTaxonomy, CollectionState, TaxonomyKind, ContentType, ContentLibraryTenant } from "../../models/ContentLibrary";
import type { Result } from "../../../shared/result";

export interface ContentSource {
  contentId: number;
  title: string;
  subjectId: number | null;
}

export interface IContentLibraryRepository {
  findSource(tenant: ContentLibraryTenant, input: ContentReferenceInput): Promise<Result<ContentSource | null>>;
  findReference(tenant: ContentLibraryTenant, input: ContentReferenceInput): Promise<Result<ContentReference | null>>;
  upsertReference(tenant: ContentLibraryTenant, input: ContentReferenceInput, subjectId: number | null): Promise<Result<ContentReference>>;
  listReferences(tenant: ContentLibraryTenant, filters: ContentReferenceFilters): Promise<Result<ContentReference[]>>;
  replaceReferenceTaxonomies(tenant: ContentLibraryTenant, reference: ContentReferenceInput, taxonomyIds: number[]): Promise<Result<ContentReference | null>>;

  listTaxonomies(tenant: ContentLibraryTenant, includeArchived: boolean): Promise<Result<ContentLibraryTaxonomy[]>>;
  createTaxonomy(input: { tenant: ContentLibraryTenant; facultyId: number; kind: TaxonomyKind; name: string; actorId: number }): Promise<Result<ContentLibraryTaxonomy>>;
  renameTaxonomy(tenant: ContentLibraryTenant, id: number, name: string, actorId: number): Promise<Result<ContentLibraryTaxonomy | null>>;
  archiveTaxonomy(tenant: ContentLibraryTenant, id: number, actorId: number): Promise<Result<ContentLibraryTaxonomy | null>>;
  taxonomyIdsInFaculty(tenant: ContentLibraryTenant, ids: number[]): Promise<Result<{ id: number; archivedAt: Date | null }[]>>;

  listCollections(tenant: ContentLibraryTenant, filters: CollectionFilters): Promise<Result<ContentCollection[]>>;
  getCollection(tenant: ContentLibraryTenant, id: number): Promise<Result<ContentCollection | null>>;
  createCollection(input: { tenant: ContentLibraryTenant; facultyId: number; ownerId: number; ownerRole: "assistant" | "faculty_manager"; scope: CollectionScope; subjectId: number | null; title: string; description: string | null }): Promise<Result<ContentCollection>>;
  updateCollection(tenant: ContentLibraryTenant, id: number, patch: { title?: string; description?: string | null }): Promise<Result<ContentCollection | null>>;
  replaceCollectionReferences(tenant: ContentLibraryTenant, id: number, references: ContentReferenceInput[]): Promise<Result<ContentCollection | null>>;
  transitionCollection(tenant: ContentLibraryTenant, id: number, state: CollectionState, at: Date): Promise<Result<ContentCollection | null>>;
}

export type ContentLibrarySourceType = ContentType;
