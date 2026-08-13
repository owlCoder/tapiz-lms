import type { Result } from "../../../shared/result";
import type { DocumentFolder } from "../../models/documents/DocumentFolder";
import type {
  CreateFolderDto, UpdateFolderDto, MoveFolderDto,
} from "../../dto/documents/DocumentFolderDto";
import type { ShareFolderDto } from "../../dto/documents/DocumentShareDto";

export interface IDocumentFolderService {
  create(assistantId: number, dto: CreateFolderDto): Promise<Result<DocumentFolder>>;
  update(id: number, assistantId: number, dto: UpdateFolderDto): Promise<Result<DocumentFolder>>;
  move(id: number, assistantId: number, dto: MoveFolderDto): Promise<Result<DocumentFolder>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;

  share(folderId: number, ownerId: number, dto: ShareFolderDto): Promise<Result<void>>;
  unshare(folderId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;
}
