import type { Result } from "../../../shared/result";
import type { DeckTreeDto } from "../../dto/decks/DeckTreeDto";
import type {
  CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto, DeckDto,
} from "../../dto/decks/DeckDto";
import type {
  AcquireDeckLeaseDto, RefreshDeckLeaseDto, ReleaseDeckLeaseDto, DeckLeaseDto,
} from "../../dto/decks/DeckLeaseDto";
import type { ShareDeckDto, DeckSharedUnseenCountDto, DeckShareListItem } from "../../dto/decks/DeckShareDto";

export interface IDeckService {
  getTree(subjectId: number, assistantId: number): Promise<Result<DeckTreeDto>>;
  getById(id: number, assistantId: number): Promise<Result<DeckDto>>;
  create(assistantId: number, dto: CreateDeckDto): Promise<Result<DeckDto>>;
  update(id: number, assistantId: number, dto: UpdateDeckDto): Promise<Result<DeckDto>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;
  duplicate(id: number, assistantId: number, dto: DuplicateDeckDto): Promise<Result<DeckDto>>;
  move(id: number, assistantId: number, dto: MoveDeckDto): Promise<Result<DeckDto>>;

  acquireLease(id: number, assistantId: number, dto: AcquireDeckLeaseDto): Promise<Result<DeckLeaseDto>>;
  refreshLease(id: number, assistantId: number, dto: RefreshDeckLeaseDto): Promise<Result<DeckLeaseDto>>;
  releaseLease(id: number, assistantId: number, dto: ReleaseDeckLeaseDto): Promise<Result<void>>;

  getShares(deckId: number, requesterId: number): Promise<Result<DeckShareListItem[]>>;
  share(deckId: number, ownerId: number, dto: ShareDeckDto): Promise<Result<void>>;
  unshare(deckId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;

  countUnseenShares(assistantId: number): Promise<Result<DeckSharedUnseenCountDto>>;
  markSharesSeen(assistantId: number): Promise<Result<void>>;
}
