import { z } from "zod";

/**
 * Wire mirror of the LMS deck content model
 * (`tapiz-lms/apps/api/src/Domain/dto/decks/DeckContent.ts`). Geometry arrives in DECK
 * COORDINATES — 1920x1080 design pixels — so the generator can map it 1:1 onto a 16:9 page
 * without ever knowing about screen pixels or zoom. Keep this in sync when the deck model
 * changes; the API already validates + sanitizes before persisting, this is defence in depth
 * against a malformed payload reaching jsPDF.
 */

/** Deck payload cap: 2 MB, matching `deckSchemas.ts`'s `MAX_DECK_BYTES`. */
const MAX_DECK_BYTES = 2 * 1024 * 1024;
const MAX_SLIDES = 200;
const MAX_ELEMENTS_PER_SLIDE = 100;

const hexColor = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
const fillColor = z.union([hexColor, z.literal("transparent")]);
const fileId = z.string().uuid();

const elementShadow = z.object({
  color: hexColor,
  offsetX: z.number().min(-200).max(200),
  offsetY: z.number().min(-200).max(200),
  blur: z.number().min(0).max(100),
});

const elementBase = {
  id:       z.string().min(1).max(64),
  x:        z.number(),
  y:        z.number(),
  w:        z.number(),
  h:        z.number(),
  rotation: z.number().min(-360).max(360),
  z:        z.number().int().min(0).max(10_000),
  opacity:  z.number().min(0).max(1).optional(),
  locked:   z.boolean().optional(),
  shadow:   elementShadow.optional(),
};

/** Tiptap JSON: passthrough for the same reason the API's schema is — node-specific keys. */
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
});

const imageElement = z.object({
  ...elementBase,
  type: z.literal("image"),
  fileId,
  fit:  z.enum(["cover", "contain"]).optional(),
  alt:  z.string().max(300).optional(),
});

const shapeElement = z.object({
  ...elementBase,
  type:         z.literal("shape"),
  shape:        z.enum(["rect", "ellipse", "triangle", "arrow"]),
  fill:         fillColor.optional(),
  stroke:       hexColor.optional(),
  strokeWidth:  z.number().min(0).max(64).optional(),
  cornerRadius: z.number().min(0).max(1000).optional(),
});

const lineElement = z.object({
  ...elementBase,
  type:        z.literal("line"),
  stroke:      hexColor.optional(),
  strokeWidth: z.number().min(0).max(64).optional(),
  startArrow:  z.boolean().optional(),
  endArrow:    z.boolean().optional(),
});

/** Mirrors the API's `tableElement`; see `apps/api/src/Presentation/schemas/deckSchemas.ts`. */
const tableElement = z.object({
  ...elementBase,
  type:         z.literal("table"),
  rows:         z.number().int().min(1).max(20),
  columns:      z.number().int().min(1).max(10),
  cells:        z.array(z.object({ content: tiptapDoc, fill: fillColor.optional() })).max(200),
  columnWidths: z.array(z.number().min(0.01).max(100)).max(10).optional(),
  headerRow:    z.boolean().optional(),
  borderColor:  hexColor.optional(),
  borderWidth:  z.number().min(0).max(32).optional(),
  cellPadding:  z.number().min(0).max(200).optional(),
});

/*
 * Split union rather than one `discriminatedUnion`: a table is validated leniently here (the API
 * already enforced `cells.length === rows * columns` before persisting), and the renderer treats
 * a short `cells` array as empty cells rather than failing an export over it.
 */
const slideElement = z.union([
  z.discriminatedUnion("type", [textElement, imageElement, shapeElement, lineElement]),
  tableElement,
]);

const slideBackground = z.discriminatedUnion("type", [
  z.object({ type: z.literal("color"), color: hexColor }),
  z.object({ type: z.literal("image"), fileId, fit: z.enum(["cover", "contain"]).optional() }),
]);

const slide = z.object({
  id:         z.string().min(1).max(64),
  background: slideBackground.optional(),
  elements:   z.array(slideElement).max(MAX_ELEMENTS_PER_SLIDE),
  notes:      z.string().max(10_000).optional(),
});

export const DeckBodySchema = z
  .object({
    title:  z.string().max(300),
    slides: z.array(slide).max(MAX_SLIDES),
    /** Deck-wide default background, applied to slides that carry none of their own. */
    defaultBackground: slideBackground.optional(),
  })
  .refine(
    (body) => Buffer.byteLength(JSON.stringify(body), "utf8") <= MAX_DECK_BYTES,
    { message: "Prezentacija je prevelika (max 2 MB)" },
  );

export type DeckBody = z.infer<typeof DeckBodySchema>;
export type DeckSlide = z.infer<typeof slide>;
export type DeckSlideElement = z.infer<typeof slideElement>;
export type DeckTextElement = z.infer<typeof textElement>;
export type DeckShapeElement = z.infer<typeof shapeElement>;
export type DeckLineElement = z.infer<typeof lineElement>;
export type DeckImageElement = z.infer<typeof imageElement>;
export type DeckTableElement = z.infer<typeof tableElement>;
export type DeckSlideBackground = z.infer<typeof slideBackground>;
