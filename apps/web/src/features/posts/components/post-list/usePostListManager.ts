import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { postService } from "@tapizlabs/sdk/resources/posts/postService";
import { PAGE_SIZE } from "./constants";
import type { PostEditorState } from "./types";

interface UsePostListManagerParams {
  subjectId: number;
}

export function usePostListManager({ subjectId }: UsePostListManagerParams) {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [viewId, setViewId] = useState<number | null>(null);
  const [editPost, setEditPost] = useState<PostEditorState>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId, page, PAGE_SIZE),
    queryFn: () => postService.listBySubject(subjectId, page, PAGE_SIZE).then((response) => response.data),
    placeholderData: (previous) => previous,
    staleTime: 2 * 60 * 1000,
  });

  const posts = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const handlePageChange = (next: number) => {
    setPage(next);
    if (next < totalPages) {
      queryClient.prefetchQuery({
        queryKey: qk.postsBySubject(subjectId, next + 1, PAGE_SIZE),
        queryFn: () => postService.listBySubject(subjectId, next + 1, PAGE_SIZE).then((response) => response.data),
        staleTime: 30_000,
      });
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: number) => postService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts", "subject", subjectId] });
      setDeleteId(null);
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) =>
      postService.update(id, { isPublished }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posts", "subject", subjectId] }),
  });

  const handleEdit = async (id: number) => {
    const response = await postService.get(id);
    setEditPost(response.data);
  };

  return {
    page,
    viewId,
    editPost,
    deleteId,
    isLoading,
    hasInitialLoading: isLoading && !data,
    posts,
    total,
    totalPages,
    deletePending: deleteMutation.isPending,
    onPageChange: handlePageChange,
    setViewId,
    setEditPost,
    setDeleteId,
    onEdit: handleEdit,
    onDeleteConfirm: () => {
      if (deleteId == null) return;
      deleteMutation.mutate(deleteId);
    },
    onTogglePublish: (id: number, isPublished: boolean) =>
      togglePublishMutation.mutate({ id, isPublished }),
  };
}

