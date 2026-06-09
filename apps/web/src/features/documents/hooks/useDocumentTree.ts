import { useQuery, useQueryClient } from "@tanstack/react-query";
import { documentService } from "@tapizlabs/sdk/resources/documents/documentService";
import { folderService } from "@tapizlabs/sdk/resources/documents/folderService";
import type { DocumentTreeDto } from "../models/DocumentTreeDto";
import type {
  CreateDocumentDto, MoveDocumentDto, DuplicateDocumentDto, SharePermission,
} from "../models/DocumentDto";
import type { CreateFolderDto, UpdateFolderDto, MoveFolderDto } from "../models/DocumentFolderDto";

export const documentTreeKey = (subjectId: number) => ["documents", "tree", subjectId] as const;

export function useDocumentTree(subjectId: number | null) {
  return useQuery({
    queryKey: documentTreeKey(subjectId ?? 0),
    queryFn: () => documentService.tree(subjectId!).then((r) => r.data as DocumentTreeDto),
    enabled: subjectId != null,
    staleTime: 15 * 1000,
  });
}

/** Tree mutations (create/move/share/delete for documents and folders) with tree invalidation. */
export function useDocumentTreeMutations(subjectId: number | null) {
  const qc = useQueryClient();
  const invalidate = () =>
    subjectId != null && qc.invalidateQueries({ queryKey: documentTreeKey(subjectId) });

  return {
    createDocument: async (dto: CreateDocumentDto) => {
      const res = await documentService.create(dto);
      await invalidate();
      return res.data;
    },
    duplicateDocument: async (id: number, dto?: DuplicateDocumentDto) => {
      const res = await documentService.duplicate(id, dto);
      await invalidate();
      return res.data;
    },
    moveDocument: async (id: number, dto: MoveDocumentDto) => {
      await documentService.move(id, dto);
      await invalidate();
    },
    deleteDocument: async (id: number) => {
      await documentService.delete(id);
      await invalidate();
    },
    shareDocument: async (id: number, assistantId: number, permission: SharePermission) => {
      await documentService.share(id, assistantId, permission);
      await invalidate();
    },
    unshareDocument: async (id: number, assistantId: number) => {
      await documentService.unshare(id, assistantId);
      await invalidate();
    },
    createFolder: async (dto: CreateFolderDto) => {
      const res = await folderService.create(dto);
      await invalidate();
      return res.data;
    },
    updateFolder: async (id: number, dto: UpdateFolderDto) => {
      await folderService.update(id, dto);
      await invalidate();
    },
    moveFolder: async (id: number, dto: MoveFolderDto) => {
      await folderService.move(id, dto);
      await invalidate();
    },
    deleteFolder: async (id: number) => {
      await folderService.delete(id);
      await invalidate();
    },
    shareFolder: async (id: number, assistantId: number, permission: SharePermission) => {
      await folderService.share(id, assistantId, permission);
      await invalidate();
    },
    unshareFolder: async (id: number, assistantId: number) => {
      await folderService.unshare(id, assistantId);
      await invalidate();
    },
  };
}
