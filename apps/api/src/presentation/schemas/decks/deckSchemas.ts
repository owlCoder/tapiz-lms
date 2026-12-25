import { z } from "zod";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH, DECK_CONTENT_VERSION } from "../../../Domain/dto/decks/DeckContent";

const id = z.coerce.number().int().positive();

/**
 * Deck payload cap: 2 MB. Larger than the document cap (512 KB) because a deck holds
 * many slides, but still a hard ceiling — images are `fileId` references, so anything
 * approaching this size means structure has gone wrong, not that content is legitimately big.
 */
const MAX_DECK_BYTES = 2 * 1024 * 1024;
const MAX_SLIDES = 200;
const MAX_ELEMENTS_PER_SLIDE = 100;

/** Same `#rgb`/`#rrggbb` rule the Tiptap sanitizer enforces; no CSS functions or urls. */
const hexColor = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
const fillColor = z.union([hexColor, z.literal("transparent")]);

/**
 * Storage reference. A plain UUID only — this is the check that makes it impossible to
 * inline a `data:` URL (or any other blob) into the deck jsonb.
 */
const fileId = z.string().uuid();

/**
 * Element geometry, clamped to the deck coordinate space with a generous margin so
 * elements can sit partly off-canvas (a legitimate design move) without allowing
 * absurd values that would break the PDF exporter.
 */
const COORD_MIN = -DECK_CANVAS_WIDTH;
const COORD_MAX = DECK_CANVAS_WIDTH * 2;

const elementShadow = z.object({
  color: hexColor,
  offsetX: z.number().min(-200).max(200),
  offsetY: z.number().min(-200).max(200),
  blur: z.number().min(0).max(100),
}).strict();

const elementBase = {
  id:       z.string().min(1).max(64),
  x:        z.number().min(COORD_MIN).max(COORD_MAX),
  y:        z.number().min(-DECK_CANVAS_HEIGHT).max(DECK_CANVAS_HEIGHT * 2),
  w:        z.number().min(1).max(COORD_MAX),
  h:        z.number().min(1).max(DECK_CANVAS_HEIGHT * 2),
  rotation: z.number().min(-360).max(360),
  z:        z.number().int().min(0).max(10_000),
  opacity:  z.number().min(0).max(1).optional(),
  locked:   z.boolean().optional(),
  shadow:   elementShadow.optional(),
};

/**
 * Text content is `passthrough()` for the same reason document content is: Tiptap JSON
 * carries node-specific keys. It is whitelisted server-side by `sanitizeTiptapDoc()`
 * before persistence, so passthrough here is not a hole.
 */
const tiptapDoc = z
  .object({ type: z.literal("doc"), content: z.array(z.unknown()).default([]) })
  .passthrough();

const textElement = z.object({
  ...elementBase,
  type:          z.literal("text"),
  content:       tiptapDoc,
  vAlign:        z.enum(["top", "middle", "bottom"]).optional(),
  lineHeight:    z.number().min(0.65).max(3).optional(),
  letterSpacing: z.number().min(-40).max(100).optional(),
}).strict();

const imageElement = z.object({
  ...elementBase,
  type:   z.literal("image"),
  fileId,
  fit:    z.enum(["cover", "contain"]).optional(),
  alt:    z.string().max(300).optional(),
  cornerRadius: z.number().min(0).max(1000).optional(),
}).strict();

const shapeElement = z.object({
  ...elementBase,
  type:        z.literal("shape"),
  shape:       z.enum(["rect", "ellipse", "triangle", "arrow"]),
  fill:        fillColor.optional(),
  stroke:      hexColor.optional(),
  strokeWidth: z.number().min(0).max(64).optional(),
  cornerRadius: z.number().min(0).max(1000).optional(),
}).strict();

const lineElement = z.object({
  ...elementBase,
  type:        z.literal("line"),
  stroke:      hexColor.optional(),
  strokeWidth: z.number().min(0).max(64).optional(),
  startArrow:  z.boolean().optional(),
  endArrow:    z.boolean().optional(),
}).strict();

/**
 * Table grid caps. Deliberately modest: a slide is a projection surface, and a 20x10 grid is
 * already unreadable at the back of a lecture hall. The cap also bounds the per-element cost of
 * the Tiptap sanitizer, which runs over every cell.
 */
const MAX_TABLE_ROWS = 20;
const MAX_TABLE_COLUMNS = 10;

const tableCell = z.object({
  content: tiptapDoc,
  fill: fillColor.optional(),
}).strict();

const tableElement = z.object({
  ...elementBase,
  type:         z.literal("table"),
  rows:         z.number().int().min(1).max(MAX_TABLE_ROWS),
  columns:      z.number().int().min(1).max(MAX_TABLE_COLUMNS),
  cells:        z.array(tableCell).max(MAX_TABLE_ROWS * MAX_TABLE_COLUMNS),
  columnWidths: z.array(z.number().min(0.01).max(100)).max(MAX_TABLE_COLUMNS).optional(),
  headerRow:    z.boolean().optional(),
  borderColor:  hexColor.optional(),
  borderWidth:  z.number().min(0).max(32).optional(),
  cellPadding:  z.number().min(0).max(200).optional(),
})
  .strict()
  // The renderer indexes `cells` as `row * columns + column`, so a grid whose declared size does
  // not match its cell count would render torn or throw. Rejecting here keeps that impossible.
  .refine((t) => t.cells.length === t.rows * t.columns, {
    message: "Broj ćelija mora biti rows × columns",
    path: ["cells"],
  })
  .refine((t) => !t.columnWidths || t.columnWidths.length === t.columns, {
    message: "columnWidths mora imati tačno `columns` vrednosti",
    path: ["columnWidths"],
  });

/*
 * `discriminatedUnion` cannot take `tableElement`: the two `.refine()` calls above wrap it in a
 * ZodEffects, which has no discriminator to read. The union is therefore split — the four plain
 * object schemas keep the fast discriminated path and precise per-type errors, and a table is
 * matched by its literal `type` before falling back to it.
 */
const plainSlideElement = z.discriminatedUnion("type", [
  textElement, imageElement, shapeElement, lineElement,
]);

const slideElement = z.union([plainSlideElement, tableElement]);

const slideBackground = z.discriminatedUnion("type", [
  z.object({ type: z.literal("color"), color: hexColor }).strict(),
  z.object({ type: z.literal("image"), fileId, fit: z.enum(["cover", "contain"]).optional() }).strict(),
]);

const slide = z.object({
  id:         z.string().min(1).max(64),
  background: slideBackground.optional(),
  elements:   z.array(slideElement).max(MAX_ELEMENTS_PER_SLIDE),
  notes:      z.string().max(10_000).optional(),
}).strict();

export const deckContentSchema = z
  .object({
    version: z.number().int().min(1).max(DECK_CONTENT_VERSION),
    slides:  z.array(slide).max(MAX_SLIDES),
  })
  .strict()
  .refine(
    (deck) => Buffer.byteLength(JSON.stringify(deck), "utf8") <= MAX_DECK_BYTES,
    { message: "Prezentacija je prevelika (max 2 MB)" },
  );

const deckConfig = z.object({
  background:  slideBackground.optional(),
  fontFamily:  z.string().max(100).optional(),
  accentColor: hexColor.optional(),
  themeId:     z.string().min(1).max(80).regex(/^[a-z0-9-]+$/).optional(),
}).strict();

const permission = z.enum(["view", "edit"]);

// --- params ---
export const deckIdParamSchema = z.object({ id });
export const subjectIdParamSchema = z.object({ subjectId: id });
export const deckFolderIdParamSchema = z.object({ id });
export const deckShareParamSchema = z.object({ id, assistantId: id });
export const deckFolderShareParamSchema = z.object({ id, assistantId: id });

// --- decks ---
export const createDeckSchema = z.object({
  title:     z.string().min(1).max(300),
  subjectId: z.number().int().positive(),
  folderId:  z.number().int().positive().nullable().optional(),
});

export const updateDeckSchema = z.object({
  title:            z.string().min(1).max(300).optional(),
  slides:           deckContentSchema.optional(),
  deckConfig:       deckConfig.optional(),
  editingSessionId: z.string().uuid().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Nema izmena" });

export const moveDeckSchema = z.object({
  subjectId: z.number().int().positive(),
  folderId:  z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const duplicateDeckSchema = z.object({
  title:    z.string().min(1).max(300).optional(),
  folderId: z.number().int().positive().nullable().optional(),
});

/** Owner-only content freeze; explicit boolean rather than two verbs so it is idempotent. */
export const setDeckLockSchema = z.object({ locked: z.boolean() });

// --- lease ---
export const acquireDeckLeaseSchema = z.object({ sessionId: z.string().uuid() });
export const refreshDeckLeaseSchema = z.object({ sessionId: z.string().uuid() });
export const releaseDeckLeaseSchema = z.object({ sessionId: z.string().uuid() });

// --- shares ---
export const shareDeckSchema = z.object({
  assistantId: z.number().int().positive(),
  permission,
});

// --- folders ---
export const createDeckFolderSchema = z.object({
  name:      z.string().min(1).max(200),
  subjectId: z.number().int().positive(),
  parentId:  z.number().int().positive().nullable().optional(),
});

export const updateDeckFolderSchema = z.object({
  name:      z.string().min(1).max(200).optional(),
  sortOrder: z.number().int().min(0).optional(),
}).refine((v) => Object.keys(v).length > 0, { message: "Nema izmena" });

/** Folder move targets a PARENT folder, not a containing folder — distinct from moveDeckSchema. */
export const moveDeckFolderSchema = z.object({
  subjectId: z.number().int().positive(),
  parentId:  z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const shareDeckFolderSchema = z.object({
  assistantId: z.number().int().positive(),
  permission,
});

export type DeckContentInput = z.infer<typeof deckContentSchema>;
export type DeckConfigInput = z.infer<typeof deckConfig>;
