import apiClient from "../../client/apiClient";

export type ContentType = "document" | "deck" | "form" | "material" | "quiz" | "practical_activity";
export type TaxonomyKind = "tag" | "category";
export type CollectionState = "draft" | "published" | "archived";
export type CollectionScope = "faculty" | "subject";
export interface ContentReferenceInput { contentType: ContentType; contentId: number; }
export interface ContentLibraryTaxonomy { id: number; facultyId: number; kind: TaxonomyKind; name: string; archivedAt: string | null; createdBy: number; updatedBy: number; createdAt: string; updatedAt: string; }
export interface ContentReference extends ContentReferenceInput { id: number; facultyId: number; subjectId: number | null; title: string; taxonomyIds: number[]; }
export interface ContentCollection { id: number; facultyId: number; ownerId: number; ownerRole: "assistant" | "faculty_manager"; scope: CollectionScope; subjectId: number | null; title: string; description: string | null; state: CollectionState; references: ContentReference[]; createdAt: string; updatedAt: string; publishedAt: string | null; archivedAt: string | null; }

export const contentLibraryService = {
  listTaxonomies: (includeArchived = false) => apiClient.get<ContentLibraryTaxonomy[]>("/content-library/taxonomy", { params: { includeArchived } }).then((r) => r.data),
  createTaxonomy: (input: { kind: TaxonomyKind; name: string }) => apiClient.post<ContentLibraryTaxonomy>("/content-library/taxonomy", input).then((r) => r.data),
  renameTaxonomy: (id: number, name: string) => apiClient.patch<ContentLibraryTaxonomy>(`/content-library/taxonomy/${id}`, { name }).then((r) => r.data),
  archiveTaxonomy: (id: number) => apiClient.post<ContentLibraryTaxonomy>(`/content-library/taxonomy/${id}/archive`).then((r) => r.data),
  listReferences: (filters: { contentType?: ContentType; contentId?: number; subjectId?: number; taxonomyId?: number; search?: string } = {}) => apiClient.get<ContentReference[]>("/content-library/references", { params: filters }).then((r) => r.data),
  setReferenceTaxonomies: (reference: ContentReferenceInput, taxonomyIds: number[]) => apiClient.put<ContentReference>(`/content-library/references/${reference.contentType}/${reference.contentId}/taxonomies`, { taxonomyIds }).then((r) => r.data),
  listCollections: (filters: { state?: CollectionState; scope?: CollectionScope; contentType?: ContentType; subjectId?: number; taxonomyId?: number; search?: string } = {}) => apiClient.get<ContentCollection[]>("/content-library/collections", { params: filters }).then((r) => r.data),
  getCollection: (id: number) => apiClient.get<ContentCollection>(`/content-library/collections/${id}`).then((r) => r.data),
  createCollection: (input: { scope: CollectionScope; subjectId: number | null; title: string; description: string | null; references: ContentReferenceInput[] }) => apiClient.post<ContentCollection>("/content-library/collections", input).then((r) => r.data),
  updateCollection: (id: number, input: { title?: string; description?: string | null }) => apiClient.patch<ContentCollection>(`/content-library/collections/${id}`, input).then((r) => r.data),
  replaceReferences: (id: number, references: ContentReferenceInput[]) => apiClient.put<ContentCollection>(`/content-library/collections/${id}/references`, { references }).then((r) => r.data),
  publishCollection: (id: number) => apiClient.post<ContentCollection>(`/content-library/collections/${id}/publish`).then((r) => r.data),
  archiveCollection: (id: number) => apiClient.post<ContentCollection>(`/content-library/collections/${id}/archive`).then((r) => r.data),
};
