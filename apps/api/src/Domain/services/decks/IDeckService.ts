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

  /** Authorized read of everything a `.tapizdeck` archive carries (view-or-better). */
  loadForArchive(id: number, assistantId: number): Promise<Result<{
    title: string;
    subjectId: number;
    content: unknown;
    deckConfig: unknown;
  }>>;

  /** Verifies create access to a subject/folder without writing; gates an import's unzip. */
  authorizeImport(assistantId: number, subjectId: number, folderId: number | null): Promise<Result<void>>;

  /** Creates a new deck from an imported archive payload; never overwrites an existing one. */
  createFromImport(assistantId: number, params: {
    title: string;
    subjectId: number;
    folderId?: number | null;
    content: unknown;
    deckConfig?: unknown;
  }): Promise<Result<DeckDto>>;
  update(id: number, assistantId: number, dto: UpdateDeckDto): Promise<Result<DeckDto>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;
  duplicate(id: number, assistantId: number, dto: DuplicateDeckDto): Promise<Result<DeckDto>>;
  move(id: number, assistantId: number, dto: MoveDeckDto): Promise<Result<DeckDto>>;
  /** Owner-only durable content freeze; unrelated to the short-lived edit lease below. */
  setLock(id: number, assistantId: number, dto: SetDeckLockDto): Promise<Result<DeckDto>>;
  /** Slides + title for PDF export, gated by the same view-or-better permission as `getById`. */
  getForExport(id: number, assistantId: number): Promise<Result<DeckExportDto>>;

  /**
   * Authorizes an inline-image upload and resolves the deck's subject.
   *
   * Requires owner/edit and an unlocked deck — placing an image IS a content edit, so it must obey
   * the same gates as `update`. Returns only `subjectId` because that is all the storage scope
   * needs; the image service itself stays free of deck semantics.
   */
  authorizeImageUpload(id: number, assistantId: number): Promise<Result<{ subjectId: number }>>;

  /** Authorizes resolving a signed URL for an image already in the deck (view-or-better). */
  authorizeImageRead(id: number, assistantId: number): Promise<Result<{ subjectId: number }>>;

  acquireLease(id: number, assistantId: number, dto: AcquireDeckLeaseDto): Promise<Result<DeckLeaseDto>>;
  refreshLease(id: number, assistantId: number, dto: RefreshDeckLeaseDto): Promise<Result<DeckLeaseDto>>;
  releaseLease(id: number, assistantId: number, dto: ReleaseDeckLeaseDto): Promise<Result<void>>;

  getShares(deckId: number, requesterId: number): Promise<Result<DeckShareListItem[]>>;
  share(deckId: number, ownerId: number, dto: ShareDeckDto): Promise<Result<void>>;
  unshare(deckId: number, ownerId: number, targetAssistantId: number): Promise<Result<void>>;

  countUnseenShares(assistantId: number): Promise<Result<DeckSharedUnseenCountDto>>;
  markSharesSeen(assistantId: number): Promise<Result<void>>;
}
