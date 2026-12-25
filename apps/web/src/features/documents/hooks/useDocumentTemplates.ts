import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/documents";
import type {
  CreateDocumentTemplateDto,
  DocumentTemplateDetail,
  DocumentTemplateListItem,
  UpdateDocumentTemplateDto,
} from "@tapizlabs/sdk/contracts";

export const documentTemplatesKey = ["documents", "templates"] as const;

/**
 * Templates saved by colleagues at the caller's faculty.
 *
 * No faculty argument: the API derives scope from the token, so there is nothing to key on beyond
 * the current user. Built-in starter templates stay client-side in `templates/documentTemplates.ts`
 * and are not fetched.
 */
export function useDocumentTemplates(enabled = true) {
  return useQuery({
    queryKey: documentTemplatesKey,
    queryFn: () => documentService.listTemplates().then((r) => r.data as DocumentTemplateListItem[]),
    enabled,
    // Rarely changes, and a stale entry costs nothing: picking one refetches the body anyway.
    staleTime: 5 * 60 * 1000,
  });
}

/** Loads a shared template body only while it is selected for the gallery preview. */
export function useDocumentTemplatePreview(id: number | null, enabled = true) {
  return useQuery({
    queryKey: [...documentTemplatesKey, "preview", id],
    queryFn: () => fetchDocumentTemplate(id as number),
    enabled: enabled && id != null,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDocumentTemplateMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: documentTemplatesKey });

  const create = useMutation({
    mutationFn: (dto: CreateDocumentTemplateDto) =>
      documentService.createTemplate(dto).then((r) => r.data as DocumentTemplateListItem),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateDocumentTemplateDto }) =>
      documentService.updateTemplate(id, dto).then((r) => r.data as DocumentTemplateListItem),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => documentService.deleteTemplate(id),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

/** Fetches one template's body, on demand: the list deliberately omits content. */
export function fetchDocumentTemplate(id: number): Promise<DocumentTemplateDetail> {
  return documentService.getTemplate(id).then((r) => r.data as DocumentTemplateDetail);
}
