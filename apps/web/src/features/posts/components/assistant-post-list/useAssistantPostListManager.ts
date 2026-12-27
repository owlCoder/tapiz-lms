import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { postService } from "@tapizlabs/sdk/posts";
import type { PostDetailDto } from "../../models/PostDetailDto";
import { PAGE_SIZE } from "./utils";

export function useAssistantPostListManager(subjectId: number) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState<PostDetailDto | "new" | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const invalidateKey = ["posts", "subject", subjectId] as const;
  const refresh = () => queryClient.invalidateQueries({ queryKey: invalidateKey });
  const fetchPage = (number: number) => postService.listBySubject(subjectId, number, PAGE_SIZE).then((response) => response.data);

  const { data, isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId, page, PAGE_SIZE),
    queryFn: () => fetchPage(page),
    placeholderData: (previous) => previous,
    staleTime: 2 * 60 * 1000,
  });

  const totalPages = data?.totalPages ?? 1;

  const deleteMutation = useMutation({
    mutationFn: (id: number) => postService.delete(id),
    onSuccess: () => {
      refresh();
      setDeleteId(null);
      setSelectedId(null);
    },
  });
  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) => postService.update(id, { isPublished }),
    onSuccess: refresh,
  });
  // Pinning reorders the feed, so this refetches: a pinned post may have to jump onto an earlier page.
  const pinMutation = useMutation({
    mutationFn: ({ id, pinned }: { id: number; pinned: boolean }) => postService.update(id, { pinned }),
    onSuccess: refresh,
  });

  const openEditor = async (id: number) => {
    setOpeningId(id);
    try {
      const response = await postService.get(id);
      setEditing(response.data);
    } finally {
      setOpeningId(null);
    }
  };

  const onPageChange = (next: number) => {
    setPage(next);
    if (next < totalPages) {
      queryClient.prefetchQuery({ queryKey: qk.postsBySubject(subjectId, next + 1, PAGE_SIZE), queryFn: () => fetchPage(next + 1), staleTime: 30_000 });
    }
  };

  return {
    page,
    totalPages,
    total: data?.total ?? 0,
    posts: data?.data ?? [],
    isLoading,
    listPending: isLoading && !data,
    invalidateKey,
    editing,
    openingId,
    deleteId,
    selectedId,
    setSelectedId,
    deletePending: deleteMutation.isPending,
    openNew: () => setEditing("new"),
    openEditor,
    closeEditor: () => setEditing(null),
    saved: () => {
      setEditing(null);
      if (editing && editing !== "new") queryClient.invalidateQueries({ queryKey: qk.post(editing.id) });
      refresh();
    },
    setDeleteId,
    onPageChange,
    onDeleteConfirm: () => {
      if (deleteId != null) deleteMutation.mutate(deleteId);
    },
    onTogglePublish: (id: number, isPublished: boolean) => publishMutation.mutate({ id, isPublished }),
    onTogglePin: (id: number, pinned: boolean) => pinMutation.mutate({ id, pinned }),
  };
}
