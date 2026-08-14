import type { Result } from "../../../shared/result";
import type { CollectionFilters, ContentCollection, ContentLibraryActor, ContentLibraryTaxonomy, ContentReference, ContentReferenceFilters, ContentReferenceInput, CollectionScope, TaxonomyKind } from "../../models/ContentLibrary";

export interface IContentLibraryService {
  listTaxonomies(actor: ContentLibraryActor, includeArchived: boolean): Promise<Result<ContentLibraryTaxonomy[]>>;
  createTaxonomy(actor: ContentLibraryActor, input: { kind: TaxonomyKind; name: string }): Promise<Result<ContentLibraryTaxonomy>>;
  renameTaxonomy(actor: ContentLibraryActor, id: number, name: string): Promise<Result<ContentLibraryTaxonomy>>;
  archiveTaxonomy(actor: ContentLibraryActor, id: number): Promise<Result<ContentLibraryTaxonomy>>;
  listReferences(actor: ContentLibraryActor, filters: ContentReferenceFilters): Promise<Result<ContentReference[]>>;
  setReferenceTaxonomies(actor: ContentLibraryActor, input: ContentReferenceInput, taxonomyIds: number[]): Promise<Result<ContentReference>>;
  listCollections(actor: ContentLibraryActor, filters: CollectionFilters): Promise<Result<ContentCollection[]>>;
  getCollection(actor: ContentLibraryActor, id: number): Promise<Result<ContentCollection>>;
  createCollection(actor: ContentLibraryActor, input: { scope: CollectionScope; subjectId: number | null; title: string; description: string | null; references: ContentReferenceInput[] }): Promise<Result<ContentCollection>>;
  updateCollection(actor: ContentLibraryActor, id: number, patch: { title?: string; description?: string | null }): Promise<Result<ContentCollection>>;
  replaceCollectionReferences(actor: ContentLibraryActor, id: number, references: ContentReferenceInput[]): Promise<Result<ContentCollection>>;
  publishCollection(actor: ContentLibraryActor, id: number): Promise<Result<ContentCollection>>;
  archiveCollection(actor: ContentLibraryActor, id: number): Promise<Result<ContentCollection>>;
}
