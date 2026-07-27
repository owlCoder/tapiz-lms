export type {
  DeckContent, DeckConfig, Slide, SlideElement, SlideBackground,
  TextElement, ImageElement, ShapeElement, LineElement,
  ElementBase, ElementShadow, ElementType, ShapeKind,
} from "@tapizlabs/sdk/contracts";
export {
  DECK_CANVAS_WIDTH, DECK_CANVAS_HEIGHT, DECK_CONTENT_VERSION, EMPTY_DECK_CONTENT,
} from "@tapizlabs/sdk/contracts";
export type {
  DeckDto, DeckNodeDto, DeckPermission, DeckSharePermission,
  CreateDeckDto, UpdateDeckDto, MoveDeckDto, DuplicateDeckDto, SetDeckLockDto, DeckShareListItem,
} from "@tapizlabs/sdk/contracts";
export type {
  DeckFolderNodeDto, CreateDeckFolderDto, UpdateDeckFolderDto, MoveDeckFolderDto,
} from "@tapizlabs/sdk/contracts";
export type { DeckTreeDto, DeckTreeBucket } from "@tapizlabs/sdk/contracts";
/*
 * `DeckSharedUnseenCountDto` is deliberately not re-exported: the "shared with me" unseen badge was
 * dropped when every subject assistant gained implicit read access, so a count of unseen shares no
 * longer points at anything the user can act on. The backend endpoints still exist.
 */
export type { DeckLeaseDto } from "@tapizlabs/sdk/contracts";
