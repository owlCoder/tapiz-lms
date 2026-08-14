export const CONTENT_TYPES = ["document", "deck", "form", "material", "quiz", "practical_activity"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];
export type TaxonomyKind = "tag" | "category";
export type CollectionScope = "faculty" | "subject";
export type CollectionState = "draft" | "published" | "archived";

/** Domain-owned tenant seam; infrastructure can adapt its request context structurally. */
export interface ContentLibraryTenant {
  universityId: number | null;
  facultyId: number | null;
}

export interface ContentLibraryActor {
  id: number;
  role: "assistant" | "student" | "faculty_manager";
  tenant: ContentLibraryTenant;
}

export interface ContentLibraryTaxonomy {
  id: number;
  facultyId: number;
  kind: TaxonomyKind;
  name: string;
  archivedAt: Date | null;
  createdBy: number;
  updatedBy: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContentReferenceInput {
  contentType: ContentType;
  contentId: number;
}

export interface ContentReference extends ContentReferenceInput {
  id: number;
  facultyId: number;
  subjectId: number | null;
  title: string;
  taxonomyIds: number[];
}

export interface ContentCollection {
  id: number;
  facultyId: number;
  ownerId: number;
  ownerRole: "assistant" | "faculty_manager";
  scope: CollectionScope;
  subjectId: number | null;
  title: string;
  description: string | null;
  state: CollectionState;
  references: ContentReference[];
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  archivedAt: Date | null;
}

export interface ContentReferenceFilters {
  contentType?: ContentType;
  contentId?: number;
  subjectId?: number;
  taxonomyId?: number;
  search?: string;
}

export interface CollectionFilters extends ContentReferenceFilters {
  state?: CollectionState;
  scope?: CollectionScope;
}

export function dedupeContentReferences(references: readonly ContentReferenceInput[]): ContentReferenceInput[] {
  const seen = new Set<string>();
  return references.filter((reference) => {
    const key = `${reference.contentType}:${reference.contentId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function canTransitionCollectionState(from: CollectionState, to: CollectionState): boolean {
  if (from === "draft") return to === "published" || to === "archived";
  if (from === "published") return to === "archived";
  return false;
}
