import { useQuery } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/documents";
import type { DocumentDto } from "../models/DocumentDto";

export const documentKey = (id: number) => ["documents", "detail", id] as const;

export function useDocument(id: number | null) {
  const queryId = id ?? 0;
  return useQuery({
    queryKey: documentKey(queryId),
    queryFn: () => documentService.get(queryId).then((r) => r.data as DocumentDto),
    enabled: id != null,
    staleTime: 0,
  });
}
