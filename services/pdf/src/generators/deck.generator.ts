import { jsPDF } from "jspdf";
import { registerFonts } from "../helpers/pdf";
import type { RGB } from "../core/colors";
import type {
  DeckBody,
  DeckImageElement,
  DeckLineElement,
  DeckShapeElement,
  DeckSlide,
  DeckSlideElement,
  DeckTableElement,
  DeckTextElement,
} from "../schemas/deck.schema";
import {
  PAGE_H_MM,
  PAGE_W_MM,
  deckFont,
  flattenTiptap,
  hexToRgb,
  runWidth,
  u,
  type DeckTextLine,
  type DeckTextRun,
} from "./deckHelpers";

/**
 * Renders a deck to PDF, one slide per page.
 *
 * The deck canvas is a fixed 1920x1080 coordinate space scaled by a single CSS transform in the
 * editor, so the export is the same idea with a different scale factor: a 16:9 page whose width
 * maps to 1920 deck units. Element `x/y/w/h` therefore need no layout pass, only `u()`.
 */

const DEFAULT_SLIDE_BG: RGB = [255, 255, 255];
const DEFAULT_SHAPE_FILL = "#7759c2";
const DEFAULT_LINE_STROKE = "#171321";
const DEFAULT_LINE_HEIGHT = 1.16;
const IMAGE_PLACEHOLDER_BG: RGB = [241, 240, 244];
const IMAGE_PLACEHOLDER_FG: RGB = [138, 134, 150];

export function generateDeckPdf(body: DeckBody): Uint8Array {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [PAGE_W_MM, PAGE_H_MM],
  });
  registerFonts(doc);
  doc.setDocumentProperties({ title: body.title });

  const slides = body.slides.length > 0 ? body.slides : [{ id: "empty", elements: [] } as DeckSlide];

  slides.forEach((slide, index) => {
    if (index > 0) doc.addPage([PAGE_W_MM, PAGE_H_MM], "landscape");
    drawSlide(doc, slide, body);
  });

  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}

function drawSlide(doc: jsPDF, slide: DeckSlide, body: DeckBody): void {
  const background = slide.background ?? body.defaultBackground;
  const bg = background?.type === "color" ? hexToRgb(background.color) ?? DEFAULT_SLIDE_BG : DEFAULT_SLIDE_BG;
  doc.setFillColor(...bg);
  doc.rect(0, 0, PAGE_W_MM, PAGE_H_MM, "F");

  // `z` ascending is paint order, exactly as the editor stacks them. A stable index tiebreak
  // keeps two elements sharing a `z` in their authored order instead of an arbitrary one.
  const ordered = slide.elements
    .map((element, index) => ({ element, index }))
    .sort((a, b) => a.element.z - b.element.z || a.index - b.index)
    .map((entry) => entry.element);

  for (const element of ordered) drawElement(doc, element);
}

function drawElement(doc: jsPDF, element: DeckSlideElement): void {
  const opacity = element.opacity ?? 1;
  const rotation = element.rotation ?? 0;
  const needsState = opacity < 1 || rotation !== 0;

  if (needsState) {
    doc.saveGraphicsState();
    if (opacity < 1) applyOpacity(doc, opacity);
    if (rotation !== 0) applyRotation(doc, element.x + element.w / 2, element.y + element.h / 2, rotation);
  }

  switch (element.type) {
    case "shape": drawShape(doc, element); break;
    case "line":  drawLine(doc, element); break;
    case "text":  drawText(doc, element); break;
    case "image": drawImagePlaceholder(doc, element); break;
    case "table": drawTable(doc, element); break;
  }

  if (needsState) doc.restoreGraphicsState();
}

/**
 * jsPDF exposes `GState`/`Matrix` as runtime constructors on the document instance, but its
 * bundled typings declare them only on the module namespace, so both need a narrow local cast.
 */
interface JsPdfGraphicsApi {
  GState: new (parameters: { opacity: number; "stroke-opacity": number }) => unknown;
  Matrix: (a: number, b: number, c: number, d: number, e: number, f: number) => never;
}

/** Applies element opacity to both fills and strokes, matching the canvas's single `opacity`. */
function applyOpacity(doc: jsPDF, opacity: number): void {
  const { GState } = doc as unknown as JsPdfGraphicsApi;
  doc.setGState(new GState({ opacity, "stroke-opacity": opacity }));
}

/**
 * Rotates the page around an element's centre. Deck rotation is clockwise in screen space while
 * the PDF matrix rotates counter-clockwise in a y-down user space, so the sine terms are negated
 * to keep the exported angle matching what the editor shows.
 */
function applyRotation(doc: jsPDF, centerXUnits: number, centerYUnits: number, degrees: number): void {
  const cx = u(centerXUnits);
  const cy = u(centerYUnits);
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const { Matrix } = doc as unknown as JsPdfGraphicsApi;
  doc.setCurrentTransformationMatrix(
    Matrix(cos, sin, -sin, cos, cx - cx * cos + cy * sin, cy - cx * sin - cy * cos),
  );
}

function drawShape(doc: jsPDF, element: DeckShapeElement): void {
  const fill = hexToRgb(element.fill ?? DEFAULT_SHAPE_FILL);
  const stroke = hexToRgb(element.stroke);
  const strokeWidth = element.strokeWidth ?? 0;
  const hasStroke = stroke !== null && strokeWidth > 0;
  const style = fill && hasStroke ? "FD" : fill ? "F" : hasStroke ? "S" : null;
  if (!style) return;

  if (fill) doc.setFillColor(...fill);
  if (hasStroke) {
    doc.setDrawColor(...stroke);
    doc.setLineWidth(u(strokeWidth));
  }

  const x = u(element.x);
  const y = u(element.y);
  const w = u(element.w);
  const h = u(element.h);

  switch (element.shape) {
    case "ellipse":
      doc.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, style);
      return;
    case "triangle":
      drawPolygon(doc, [[x + w / 2, y], [x + w, y + h], [x, y + h]], style);
      return;
    case "arrow":
      // Same proportions as the editor's `0,35 60,35 60,10 100,50 60,90 60,65 0,65` polygon.
      drawPolygon(doc, ([
        [0, 0.35], [0.6, 0.35], [0.6, 0.1], [1, 0.5], [0.6, 0.9], [0.6, 0.65], [0, 0.65],
      ] as const).map(([fx, fy]) => [x + fx * w, y + fy * h] as [number, number]), style);
      return;
    default: {
      const radius = Math.min(u(element.cornerRadius ?? 0), w / 2, h / 2);
      if (radius > 0) doc.roundedRect(x, y, w, h, radius, radius, style);
      else doc.rect(x, y, w, h, style);
    }
  }
}

function drawPolygon(doc: jsPDF, points: [number, number][], style: string): void {
  const [first, ...rest] = points;
  doc.lines(
    rest.map(([px, py], index) => {
      const [prevX, prevY] = index === 0 ? first : rest[index - 1];
      return [px - prevX, py - prevY];
    }),
    first[0],
    first[1],
    [1, 1],
    style,
    true,
  );
}

function drawLine(doc: jsPDF, element: DeckLineElement): void {
  const stroke = hexToRgb(element.stroke ?? DEFAULT_LINE_STROKE);
  if (!stroke) return;
  const strokeWidth = element.strokeWidth ?? 4;

  const x1 = u(element.x);
  const x2 = u(element.x + element.w);
  const y = u(element.y + element.h / 2);

  doc.setDrawColor(...stroke);
  doc.setLineWidth(u(strokeWidth));
  doc.line(x1, y, x2, y);

  const head = u(Math.max(strokeWidth * 3, 12));
  doc.setFillColor(...stroke);
  if (element.endArrow) drawPolygon(doc, [[x2, y], [x2 - head, y - head / 2], [x2 - head, y + head / 2]], "F");
  if (element.startArrow) drawPolygon(doc, [[x1, y], [x1 + head, y - head / 2], [x1 + head, y + head / 2]], "F");
}

/**
 * Images live in the storage service and are referenced by id only; resolving one into bytes is
 * part of the media pipeline the editor itself does not render yet (`SlideElementView` shows the
 * same placeholder). The export keeps the element's real geometry so the layout stays honest.
 */
function drawImagePlaceholder(doc: jsPDF, element: DeckImageElement): void {
  const x = u(element.x);
  const y = u(element.y);
  const w = u(element.w);
  const h = u(element.h);

  doc.setFillColor(...IMAGE_PLACEHOLDER_BG);
  doc.setDrawColor(...IMAGE_PLACEHOLDER_FG);
  doc.setLineWidth(u(2));
  doc.roundedRect(x, y, w, h, u(8), u(8), "FD");

  const label = element.alt?.trim();
  if (!label) return;
  doc.setFont(deckFont(undefined), "normal");
  doc.setFontSize(u(28) * (72 / 25.4));
  doc.setTextColor(...IMAGE_PLACEHOLDER_FG);
  doc.text(label, x + w / 2, y + h / 2, { align: "center", baseline: "middle", maxWidth: w - u(24) });
}

function drawText(doc: jsPDF, element: DeckTextElement): void {
  const blocks = flattenTiptap(element);
  if (blocks.length === 0) return;

  const lineHeight = element.lineHeight ?? DEFAULT_LINE_HEIGHT;
  const letterSpacing = element.letterSpacing ?? 0;
  const lines = wrapBlocks(doc, blocks, element.w, letterSpacing);
  if (lines.length === 0) return;

  const totalHeight = lines.reduce((sum, line) => sum + line.spaceBefore + line.height * lineHeight, 0);
  const vAlign = element.vAlign ?? "top";
  let cursorY = element.y
    + (vAlign === "middle" ? Math.max(0, (element.h - totalHeight) / 2)
      : vAlign === "bottom" ? Math.max(0, element.h - totalHeight)
      : 0);

  for (const line of lines) {
    cursorY += line.spaceBefore;
    const lineBoxHeight = line.height * lineHeight;
    // Baseline sits at the bottom of the glyph box, with the extra leading split above it.
    const baselineY = cursorY + (lineBoxHeight + line.height * 0.72) / 2;
    drawWrappedLine(doc, line, element.x, baselineY, element.w, letterSpacing);
    cursorY += lineBoxHeight;
  }
}

/**
 * Draws a table: cell fills, then grid lines, then each cell's text.
 *
 * Cell text reuses `drawText` by synthesizing a text element for the cell's inner box, so a cell
 * wraps, aligns and styles exactly the way a standalone text box does — there is no second text
 * layout implementation to keep in step with the first.
 *
 * Column widths are relative weights (see the model), normalized here. Rows are equal height:
 * measuring text to auto-size them would need a wrap pass per cell before anything is drawn, and
 * a slide table is small enough that equal rows read fine.
 */
function drawTable(doc: jsPDF, element: DeckTableElement): void {
  const { rows, columns, cells } = element;
  if (rows < 1 || columns < 1) return;

  const padding = element.cellPadding ?? 12;
  const borderWidth = element.borderWidth ?? 2;
  const borderRgb = hexToRgb(element.borderColor) ?? [209, 208, 211];

  const weights = element.columnWidths?.length === columns
    ? element.columnWidths
    : Array.from({ length: columns }, () => 1);
  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || columns;

  // Left edge of each column, plus the table's right edge as the final entry.
  const xs: number[] = [element.x];
  for (let c = 0; c < columns; c++) {
    xs.push(xs[c] + (weights[c] / totalWeight) * element.w);
  }
  const rowHeight = element.h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const cell = cells[r * columns + c];
      const fill = hexToRgb(cell?.fill);
      if (!fill) continue;
      doc.setFillColor(...fill);
      doc.rect(u(xs[c]), u(element.y + r * rowHeight), u(xs[c + 1] - xs[c]), u(rowHeight), "F");
    }
  }

  if (borderWidth > 0) {
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(u(borderWidth));
    for (let r = 0; r <= rows; r++) {
      const y = u(element.y + r * rowHeight);
      doc.line(u(element.x), y, u(element.x + element.w), y);
    }
    for (let c = 0; c <= columns; c++) {
      doc.line(u(xs[c]), u(element.y), u(xs[c]), u(element.y + element.h));
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const cell = cells[r * columns + c];
      if (!cell) continue;
      drawText(doc, {
        ...element,
        type: "text",
        content: cell.content,
        x: xs[c] + padding,
        y: element.y + r * rowHeight + padding,
        w: Math.max(1, xs[c + 1] - xs[c] - padding * 2),
        h: Math.max(1, rowHeight - padding * 2),
        vAlign: "middle",
        // Rotation and opacity are already applied to the whole table by `drawElement`; passing
        // them through here would apply them a second time, per cell.
        rotation: 0,
        opacity: 1,
      } as DeckTextElement);
    }
  }
}

interface WrappedLine {
  runs: DeckTextRun[];
  align: DeckTextLine["align"];
  /** Tallest run in the line, in deck units — drives the line box. */
  height: number;
  width: number;
  spaceBefore: number;
}

/** Greedy word wrap inside the element box. Runs keep their own size/colour/weight. */
function wrapBlocks(
  doc: jsPDF,
  blocks: DeckTextLine[],
  boxWidth: number,
  letterSpacing: number,
): WrappedLine[] {
  const lines: WrappedLine[] = [];

  for (const block of blocks) {
    let current: DeckTextRun[] = [];
    let currentWidth = 0;
    let isFirstLine = true;

    const marker = block.marker;
    const pushLine = (): void => {
      const runs = current;
      current = [];
      currentWidth = 0;
      if (runs.length === 0 && !isFirstLine) return;
      lines.push({
        runs,
        align: block.align,
        height: runs.reduce((max, run) => Math.max(max, run.fontSize), 0) || 40,
        width: runs.reduce((sum, run) => sum + runWidth(doc, run, letterSpacing), 0),
        spaceBefore: isFirstLine ? block.spaceBefore : 0,
      });
      isFirstLine = false;
    };

    if (marker && block.runs.length > 0) {
      const markerRun: DeckTextRun = { ...block.runs[0], text: marker };
      current.push(markerRun);
      currentWidth += runWidth(doc, markerRun, letterSpacing);
    }

    for (const run of block.runs) {
      if (run.text === "\n") {
        pushLine();
        continue;
      }
      for (const word of run.text.split(/(\s+)/).filter((part) => part.length > 0)) {
        const token: DeckTextRun = { ...run, text: word };
        const width = runWidth(doc, token, letterSpacing);
        if (currentWidth + width > boxWidth && current.length > 0 && word.trim()) {
          pushLine();
        }
        if (!word.trim() && current.length === 0) continue;
        current.push(token);
        currentWidth += width;
      }
    }
    pushLine();
  }

  return lines;
}

function drawWrappedLine(
  doc: jsPDF,
  line: WrappedLine,
  boxX: number,
  baselineY: number,
  boxWidth: number,
  letterSpacing: number,
): void {
  let cursorX = boxX;
  if (line.align === "center") cursorX = boxX + (boxWidth - line.width) / 2;
  else if (line.align === "right") cursorX = boxX + (boxWidth - line.width);

  for (const run of line.runs) {
    doc.setFont(deckFont(run.fontFamily), run.bold ? "bold" : run.italic ? "italic" : "normal");
    doc.setFontSize(u(run.fontSize) * (72 / 25.4));
    doc.setTextColor(...run.color);
    doc.setCharSpace(u(letterSpacing));
    doc.text(run.text, u(cursorX), u(baselineY));
    cursorX += runWidth(doc, run, letterSpacing);
  }
  doc.setCharSpace(0);
}
