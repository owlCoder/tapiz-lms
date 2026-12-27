import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { postService } from "@tapizlabs/sdk/posts";
import { PAGE_SIZE } from "./constants";

export function usePostListManager(subjectId: number) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const fetchPage = (number: number) => postService.listBySubject(subjectId, number, PAGE_SIZE).then((response) => response.data);

  const { data, isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId, page, PAGE_SIZE),
    queryFn: () => fetchPage(page),
    placeholderData: (previous) => previous,
    staleTime: 2 * 60 * 1000,
  });

  const totalPages = data?.totalPages ?? 1;

  const onPageChange = (next: number) => {
    setPage(next);
    if (next < totalPages) {
      queryClient.prefetchQuery({ queryKey: qk.postsBySubject(subjectId, next + 1, PAGE_SIZE), queryFn: () => fetchPage(next + 1), staleTime: 30_000 });
    }
  };

  return { page, isLoading, hasInitialLoading: isLoading && !data, posts: data?.data ?? [], total: data?.total ?? 0, totalPages, onPageChange };
}
