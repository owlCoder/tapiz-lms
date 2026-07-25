import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { postService } from "@tapizlabs/sdk/posts";
import { PAGE_SIZE } from "./utils";

interface UseAssistantPostListManagerParams {
  subjectId: number;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function useAssistantPostListManager({ subjectId, createOpen, onCreateOpenChange }: UseAssistantPostListManagerParams) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [internalShowNew, setInternalShowNew] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const showNew = createOpen ?? internalShowNew;
  const setShowNew = onCreateOpenChange ?? setInternalShowNew;

  const invalidateKey = ["posts", "subject", subjectId] as const;

  const { data, isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId, page, PAGE_SIZE),
    queryFn: () => postService.listBySubject(subjectId, page, PAGE_SIZE).then((response) => response.data),
    placeholderData: (prev) => prev,
    staleTime: 2 * 60 * 1000,
  });

  const posts = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const deleteMutation = useMutation({
    mutationFn: (id: number) => postService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invalidateKey });
      setDeleteId(null);
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) =>
      postService.update(id, { isPublished }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invalidateKey }),
  });

  // Pinning reorders the feed, so this always refetches rather than patching the row in place —
  // a pinned post may have to jump onto an earlier page.
  const togglePinMutation = useMutation({
    mutationFn: ({ id, pinned }: { id: number; pinned: boolean }) =>
      postService.update(id, { pinned }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invalidateKey }),
  });

  const onPageChange = (next: number) => {
    setPage(next);
    setEditingId(null);
    setShowNew(false);
    if (next < totalPages) {
      queryClient.prefetchQuery({
        queryKey: qk.postsBySubject(subjectId, next + 1, PAGE_SIZE),
        queryFn: () => postService.listBySubject(subjectId, next + 1, PAGE_SIZE).then((response) => response.data),
        staleTime: 30_000,
      });
    }
  };

  return {
    page,
    showNew,
    editingId,
    deleteId,
    posts,
    total,
    totalPages,
    isLoading,
    invalidateKey,
    deletePending: deleteMutation.isPending,
    listPending: isLoading && !data,
    setShowNew,
    setEditingId,
    setDeleteId,
    onPageChange,
    onCreateDone: () => {
      setShowNew(false);
      queryClient.invalidateQueries({ queryKey: invalidateKey });
    },
    onDeleteConfirm: () => {
      if (deleteId == null) return;
      deleteMutation.mutate(deleteId);
    },
    onTogglePublish: (id: number, isPublished: boolean) => {
      togglePublishMutation.mutate({ id, isPublished });
    },
    onTogglePin: (id: number, pinned: boolean) => {
      togglePinMutation.mutate({ id, pinned });
    },
  };
}
