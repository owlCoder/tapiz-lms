import apiClient from "../../services/apiClient";
import type {
  FolderNodeDto, CreateFolderDto, UpdateFolderDto, MoveFolderDto,
} from "../../features/documents/models/DocumentFolderDto";
import type { SharePermission } from "../../features/documents/models/DocumentDto";

export const folderService = {
  create: (dto: CreateFolderDto) =>
    apiClient.post<FolderNodeDto>("/document-folders", dto),

  update: (id: number, dto: UpdateFolderDto) =>
    apiClient.patch<FolderNodeDto>(`/document-folders/${id}`, dto),

  move: (id: number, dto: MoveFolderDto) =>
    apiClient.post<FolderNodeDto>(`/document-folders/${id}/move`, dto),

  delete: (id: number) =>
    apiClient.delete(`/document-folders/${id}`),

  share: (id: number, assistantId: number, permission: SharePermission) =>
    apiClient.post(`/document-folders/${id}/shares`, { assistantId, permission }),

  unshare: (id: number, assistantId: number) =>
    apiClient.delete(`/document-folders/${id}/shares/${assistantId}`),
};
