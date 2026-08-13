import type { Result } from "../../../shared/result";
import type { DeckFolder } from "../../models/documents/DeckFolder";
import type {
  CreateDeckFolderDto, UpdateDeckFolderDto, MoveDeckFolderDto,
} from "../../dto/decks/DeckFolderDto";
import type { ShareDeckFolderDto } from "../../dto/decks/DeckShareDto";

export interface IDeckFolderService {
  create(assistantId: number, dto: CreateDeckFolderDto): Promise<Result<DeckFolder>>;
  update(id: number, assistantId: number, dto: UpdateDeckFolderDto): Promise<Result<DeckFolder>>;
  move(id: number, assistantId: number, dto: MoveDeckFolderDto): Promise<Result<DeckFolder>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;

  share(folderId: number, ownerId: number, dto: ShareDeckFolderDto): Promise<Result<void>>;
  unshare(folderId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;
}
