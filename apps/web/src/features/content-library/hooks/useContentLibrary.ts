import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  contentLibraryService,
  type CollectionScope,
  type CollectionState,
  type ContentCollection,
  type ContentReferenceInput,
  type ContentType,
  type TaxonomyKind,
} from "@tapizlabs/sdk/content-library";

export interface ContentLibraryFilters {
  state?: CollectionState;
  scope?: CollectionScope;
  contentType?: ContentType;
  subjectId?: number;
  taxonomyId?: number;
  search?: string;
}

export interface CollectionReferenceDraft extends ContentReferenceInput {
  taxonomyIds: number[];
}

export interface SaveCollectionDraftInput {
  id?: number;
  scope: CollectionScope;
  subjectId: number | null;
  title: string;
  description: string | null;
  references: CollectionReferenceDraft[];
  publish?: boolean;
}

export function useContentLibrary(
  filters: ContentLibraryFilters = {},
  canEdit = false,
) {
  const queryClient = useQueryClient();
  const collectionsQueryKey = ["content-library", "collections", filters] as const;
  const hasCollectionFilters = Object.values(filters).some(
    (value) => value !== undefined && value !== "",
  );
  const collections = useQuery({
    queryKey: collectionsQueryKey,
    queryFn: () => contentLibraryService.listCollections(filters),
  });
  const overview = useQuery({
    queryKey: ["content-library", "collections", "overview"],
    queryFn: () => contentLibraryService.listCollections(),
    enabled: hasCollectionFilters,
  });
  const taxonomies = useQuery({
    queryKey: ["content-library", "taxonomies"],
    queryFn: () => contentLibraryService.listTaxonomies(false),
    enabled: canEdit,
  });
  const references = useQuery({
    queryKey: ["content-library", "references"],
    queryFn: () => contentLibraryService.listReferences(),
    enabled: canEdit,
  });

  const invalidateCollections = () =>
    queryClient.invalidateQueries({ queryKey: ["content-library", "collections"] });
  const invalidateReferences = () =>
    queryClient.invalidateQueries({ queryKey: ["content-library", "references"] });
  const invalidateTaxonomies = () =>
    queryClient.invalidateQueries({ queryKey: ["content-library", "taxonomies"] });

  const saveCollection = useMutation({
    mutationFn: async (input: SaveCollectionDraftInput) => {
      const refs = input.references.map(({ contentType, contentId }) => ({
        contentType,
        contentId,
      }));
      let saved: ContentCollection;
      if (input.id === undefined) {
        saved = await contentLibraryService.createCollection({
          scope: input.scope,
          subjectId: input.subjectId,
          title: input.title,
          description: input.description,
          references: refs,
        });
      } else {
        await contentLibraryService.updateCollection(input.id, {
          title: input.title,
          description: input.description,
        });
        saved = await contentLibraryService.replaceReferences(input.id, refs);
      }

      await Promise.all(
        input.references.map((reference) =>
          contentLibraryService.setReferenceTaxonomies(
            { contentType: reference.contentType, contentId: reference.contentId },
            reference.taxonomyIds,
          ),
        ),
      );

      if (input.publish) {
        return contentLibraryService.publishCollection(saved.id);
      }
      return contentLibraryService.getCollection(saved.id);
    },
    onSuccess: () => {
      void invalidateCollections();
      void invalidateReferences();
    },
  });

  const publishCollection = useMutation({
    mutationFn: contentLibraryService.publishCollection,
    onSuccess: invalidateCollections,
  });
  const archiveCollection = useMutation({
    mutationFn: contentLibraryService.archiveCollection,
    onSuccess: invalidateCollections,
  });

  const createTaxonomy = useMutation({
    mutationFn: (input: { kind: TaxonomyKind; name: string }) =>
      contentLibraryService.createTaxonomy(input),
    onSuccess: invalidateTaxonomies,
  });
  const renameTaxonomy = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      contentLibraryService.renameTaxonomy(id, name),
    onSuccess: () => {
      void invalidateTaxonomies();
      void invalidateReferences();
      void invalidateCollections();
    },
  });
  const archiveTaxonomy = useMutation({
    mutationFn: contentLibraryService.archiveTaxonomy,
    onSuccess: () => {
      void invalidateTaxonomies();
      void invalidateReferences();
      void invalidateCollections();
    },
  });

  return {
    ...collections,
    overview,
    taxonomies,
    references,
    saveCollection,
    publishCollection,
    archiveCollection,
    createTaxonomy,
    renameTaxonomy,
    archiveTaxonomy,
  };
}
