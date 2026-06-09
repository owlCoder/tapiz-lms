import { useQuery } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/resources/documents/documentService";
import type { DocumentDto } from "../models/DocumentDto";

export const documentKey = (id: number) => ["documents", "detail", id] as const;

export function useDocument(id: number | null) {
  return useQuery({
    queryKey: documentKey(id ?? 0),
    queryFn: () => documentService.get(id!).then((r) => r.data as DocumentDto),
    enabled: id != null,
    staleTime: 0,
  });
}
