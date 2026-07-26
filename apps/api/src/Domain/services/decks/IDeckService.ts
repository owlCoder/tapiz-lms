import type { Result } from "../../../shared/result";
import type { DeckTreeDto } from "../../dto/decks/DeckTreeDto";
import type {
  CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto, SetDeckLockDto, DeckDto,
} from "../../dto/decks/DeckDto";
import type {
  AcquireDeckLeaseDto, RefreshDeckLeaseDto, ReleaseDeckLeaseDto, DeckLeaseDto,
} from "../../dto/decks/DeckLeaseDto";
import type { ShareDeckDto, DeckSharedUnseenCountDto, DeckShareListItem } from "../../dto/decks/DeckShareDto";
import type { DeckExportDto } from "../../dto/decks/DeckExportDto";

export interface IDeckService {
  getTree(subjectId: number, assistantId: number): Promise<Result<DeckTreeDto>>;
  getById(id: number, assistantId: number): Promise<Result<DeckDto>>;
  create(assistantId: number, dto: CreateDeckDto): Promise<Result<DeckDto>>;
  update(id: number, assistantId: number, dto: UpdateDeckDto): Promise<Result<DeckDto>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;
  duplicate(id: number, assistantId: number, dto: DuplicateDeckDto): Promise<Result<DeckDto>>;
  move(id: number, assistantId: number, dto: MoveDeckDto): Promise<Result<DeckDto>>;
  /** Owner-only durable content freeze; unrelated to the short-lived edit lease below. */
  setLock(id: number, assistantId: number, dto: SetDeckLockDto): Promise<Result<DeckDto>>;
  /** Slides + title for PDF export, gated by the same view-or-better permission as `getById`. */
  getForExport(id: number, assistantId: number): Promise<Result<DeckExportDto>>;

  acquireLease(id: number, assistantId: number, dto: AcquireDeckLeaseDto): Promise<Result<DeckLeaseDto>>;
  refreshLease(id: number, assistantId: number, dto: RefreshDeckLeaseDto): Promise<Result<DeckLeaseDto>>;
  releaseLease(id: number, assistantId: number, dto: ReleaseDeckLeaseDto): Promise<Result<void>>;

  getShares(deckId: number, requesterId: number): Promise<Result<DeckShareListItem[]>>;
  share(deckId: number, ownerId: number, dto: ShareDeckDto): Promise<Result<void>>;
  unshare(deckId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;

  countUnseenShares(assistantId: number): Promise<Result<DeckSharedUnseenCountDto>>;
  markSharesSeen(assistantId: number): Promise<Result<void>>;
}
