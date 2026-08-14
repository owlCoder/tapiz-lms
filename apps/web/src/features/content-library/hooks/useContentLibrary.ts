import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  contentLibraryService,
  type ContentCollection,
} from "@tapizlabs/sdk/content-library";

export function useContentLibrary(search = "") {
  const queryClient = useQueryClient();
  const collectionsQueryKey = [
    "content-library",
    "collections",
    { search },
  ] as const;
  const collections = useQuery({
    queryKey: collectionsQueryKey,
    queryFn: () =>
      contentLibraryService.listCollections(search ? { search } : {}),
  });
  const invalidateCollections = () =>
    queryClient.invalidateQueries({
      queryKey: ["content-library", "collections"],
    });
  const createCollection = useMutation({
    mutationFn: contentLibraryService.createCollection,
    onSuccess: (created) => {
      queryClient.setQueryData<ContentCollection[]>(
        collectionsQueryKey,
        (current) =>
          current
            ? [
                created,
                ...current.filter((collection) => collection.id !== created.id),
              ]
            : current,
      );
      void invalidateCollections();
    },
  });
  const updateCollection = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: { title?: string; description?: string | null };
    }) => contentLibraryService.updateCollection(id, input),
    onSuccess: invalidateCollections,
  });
  return { ...collections, createCollection, updateCollection };
}
