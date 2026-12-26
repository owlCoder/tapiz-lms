import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";
import { DECK_CANVAS_HEIGHT, DECK_CANVAS_WIDTH } from "@tapizlabs/sdk/contracts";
import { SlideCanvas } from "./SlideCanvas";
import { DeckImageProvider } from "./DeckImageContext";
import type { DeckPrintPageElement } from "./DeckPrintLayer";
import { BRAND } from "../../../../config/brand";

/** Thrown when a slide with elements rasterizes to nothing but its background — see `looksBlockedByFingerprinting`. */
export class DeckExportBlockedError extends Error {
  constructor() {
    super("Deck export blocked by browser privacy protections");
    this.name = "DeckExportBlockedError";
  }
}

/** Standard 16:9 presentation page: 13.333 x 7.5 in. */
const PAGE_WIDTH_MM = 338.6667;
const PAGE_HEIGHT_MM = 190.5;
/**
 * 1280x720 is 96 DPI at the exported 13.333-inch page width. Slides are screen-first content, so
 * 720p keeps text and vector-like shapes crisp at normal viewing/printing sizes while cutting the
 * raster pixel count to 44% of the old 1920x1080 capture.
 */
const RASTER_SCALE = 2 / 3;
const JPEG_QUALITY = 0.78;
const JPEG_FALLBACK_QUALITY = 0.64;
const JPEG_SOFT_LIMIT_BYTES = 900 * 1024;

const noopSelect = () => {};
const noopChange = () => {};
const noopCommit = () => {};

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

async function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => value ? resolve(value) : reject(new Error("Failed to encode slide image")),
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Most slides land far below the soft limit at 720p. Photo-heavy slides get one cheaper re-encode
 * rather than forcing every page to use low JPEG quality; this keeps a pathological deck from
 * creeping back toward hundreds of megabytes while preserving text-heavy slides at the higher
 * default quality.
 *
 * The `Blob` is handed to jsPDF as bytes rather than a data URL on purpose: `canvas.toDataURL`
 * would base64 the image, inflating it by a third and producing a large JS string per slide that
 * has to be parsed straight back into bytes.
 */
async function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  let blob = await canvasToJpegBlob(canvas, JPEG_QUALITY);
  if (blob.size > JPEG_SOFT_LIMIT_BYTES) {
    blob = await canvasToJpegBlob(canvas, JPEG_FALLBACK_QUALITY);
  }
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Some privacy-hardened browsers (Brave's "fingerprinting" shield, certain extensions) intercept
 * `getImageData`/`toBlob` and return randomized or blank pixels to stop canvas fingerprinting.
 * `html2canvas` reads the DOM through exactly that API, so on those browsers every slide silently
 * rasterizes to nothing but its CSS background — the JPEG encodes fine, jsPDF writes a valid file,
 * and no exception is ever thrown. The export "succeeds" while producing an unusable PDF.
 *
 * Detected by sampling pixels inside a real element's box (skipping tiny/rotated ones, which are
 * unreliable to sample) and checking whether every sample exactly matches the slide's flat
 * background color. A slide with at least one element should never be visually indistinguishable
 * from its bare background; if it is, that's the fingerprinting-block signature rather than a
 * legitimately empty capture.
 */
function looksBlockedByFingerprinting(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  scale: number,
  backgroundColor: string,
): boolean {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const bg = parseCssColor(backgroundColor);
  if (!bg) return false;

  const boxes = Array.from(host.querySelectorAll<HTMLElement>("[data-element-box]"));
  let sampled = 0;

  for (const box of boxes) {
    const rect = box.getBoundingClientRect();
    const hostRect = host.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) continue;

    const cx = Math.round((rect.left - hostRect.left + rect.width / 2) * scale);
    const cy = Math.round((rect.top - hostRect.top + rect.height / 2) * scale);
    if (cx < 0 || cy < 0 || cx >= canvas.width || cy >= canvas.height) continue;

    let pixel: Uint8ClampedArray;
    try {
      pixel = ctx.getImageData(cx, cy, 1, 1).data;
    } catch {
      // A SecurityError here (tainted canvas) is a different, already-surfaced failure mode —
      // not this function's concern.
      return false;
    }

    sampled += 1;
    const matchesBackground =
      Math.abs(pixel[0] - bg[0]) <= 2 &&
      Math.abs(pixel[1] - bg[1]) <= 2 &&
      Math.abs(pixel[2] - bg[2]) <= 2;
    if (!matchesBackground) return false;
    if (sampled >= 5) break;
  }

  return sampled > 0;
}

function parseCssColor(color: string): [number, number, number] | null {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

async function waitForRenderedImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
  await Promise.all(images.map(async (image) => {
    if (!image.src) return;
    if (!image.complete) {
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        image.addEventListener("load", done, { once: true });
        image.addEventListener("error", done, { once: true });
      });
    }
    try {
      await image.decode();
    } catch {
      // html2canvas will render the normal placeholder/broken state; one bad image must not abort
      // an otherwise valid deck export.
    }
  }));
}

interface IgnoredBodyChild {
  element: Element;
  previous: string | null;
}

/**
 * html2canvas clones the owner document before it paints the requested element. Marking the live
 * application siblings as ignored keeps that clone from duplicating the entire editor, sorter,
 * dialogs and descriptor registry for every slide. Stylesheets/fonts in <head> remain available.
 */
function isolateCanvasClone(host: HTMLElement): IgnoredBodyChild[] {
  const changed: IgnoredBodyChild[] = [];
  for (const element of Array.from(document.body.children)) {
    if (element === host) continue;
    const previous = element.getAttribute("data-html2canvas-ignore");
    changed.push({ element, previous });
    element.setAttribute("data-html2canvas-ignore", "true");
  }
  return changed;
}

function restoreCanvasClone(changed: IgnoredBodyChild[]): void {
  for (const { element, previous } of changed) {
    if (previous === null) element.removeAttribute("data-html2canvas-ignore");
    else element.setAttribute("data-html2canvas-ignore", previous);
  }
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/**
 * Exports descriptors registered by `DeckPrintLayer` without ever mounting the whole deck at once.
 *
 * Old flow: every slide permanently existed as a 1920x1080 off-screen `SlideCanvas`, then every
 * html2canvas call cloned a document that contained all of those full slide trees. A 28-slide deck
 * therefore created a large resident DOM before capture and repeatedly cloned it while also holding
 * jsPDF's page images — exactly the shape that exhausted lower-memory Chrome clients.
 *
 * New flow: descriptors are tiny. One slide is rendered in an isolated temporary root, captured at
 * 1280x720, encoded to an already-compressed JPEG, added to the PDF, and its canvas is released
 * before the next slide mounts. Peak memory is therefore approximately one slide DOM + one 720p
 * RGBA canvas + the compressed JPEGs already accumulated in jsPDF, not N complete slide canvases.
 */
export async function exportDeckPdf(pageEls: HTMLElement[], fileName: string): Promise<void> {
  const descriptors = pageEls as DeckPrintPageElement[];
  if (descriptors.length === 0) return;

  const host = document.createElement("div");
  host.className = "tapiz-deck-export-host";
  Object.assign(host.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: `${DECK_CANVAS_WIDTH}px`,
    height: `${DECK_CANVAS_HEIGHT}px`,
    overflow: "hidden",
    pointerEvents: "none",
    background: "#ffffff",
  });
  document.body.appendChild(host);

  const root = createRoot(host);
  const ignoredSiblings = isolateCanvasClone(host);
  /*
   * `compress: true` is deliberately off. It makes jsPDF run its pure-JS zlib Deflate over every
   * object it writes, including each page's image stream — but those streams are already JPEG
   * (DCTDecode), so deflating them burns seconds of main-thread CPU per slide and allocates a full
   * extra copy of every image, for essentially no size win (entropy-coded data does not deflate).
   * That pass was the bulk of both the multi-minute export and its peak memory. Text/structure
   * objects in a raster deck are a negligible fraction of the file, so losing their compression
   * costs a few KB against the whole PDF.
   */
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [PAGE_WIDTH_MM, PAGE_HEIGHT_MM],
    compress: false,
  });
  // Metadata only: a slide fills the whole page, so a visible mark would cover the author's work.
  pdf.setProperties({ creator: `${BRAND.product}. ${BRAND.poweredBy}` });

  try {
    // Fonts are shared by every slide; paying this once avoids capturing fallback glyph metrics on
    // the first page and then reflowing to the real font on later pages.
    if (document.fonts?.ready) await document.fonts.ready;

    for (let i = 0; i < descriptors.length; i++) {
      const descriptor = descriptors[i];
      const slide = descriptor.__tapizSlide;
      const resolveImageUrl = descriptor.__tapizResolveImageUrl;
      if (!slide || !resolveImageUrl) throw new Error("Deck export descriptor is incomplete");

      root.render(createElement(
        DeckImageProvider,
        { value: resolveImageUrl },
        createElement(SlideCanvas, {
          slide,
          selectedId: null,
          editable: false,
          zoom: 1,
          presenting: true,
          onSelect: noopSelect,
          onChange: noopChange,
          onCommit: noopCommit,
        }),
      ));

      await nextPaint();
      await waitForRenderedImages(host);

      /*
       * Re-marked per slide rather than once before the loop: React portals that mount mid-export
       * (a toast, an autosave indicator, a dialog) are new `document.body` children which the
       * pre-loop pass never saw, so without this they would be cloned into the capture iframe for
       * every remaining slide — and could even paint into the exported image.
       */
      const perSlideIgnored = isolateCanvasClone(host);

      const canvas = await html2canvas(host, {
        scale: RASTER_SCALE,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        width: DECK_CANVAS_WIDTH,
        height: DECK_CANVAS_HEIGHT,
        windowWidth: DECK_CANVAS_WIDTH,
        windowHeight: DECK_CANVAS_HEIGHT,
        /*
         * Each capture clones the target into a hidden iframe. Without this the iframe is left
         * attached after rendering, so an N-slide deck accumulates N hidden iframes — each holding
         * a full cloned document with its own resolved styles — for the whole export. Removing the
         * container per slide is what keeps that from growing linearly.
         */
        removeContainer: true,
      });

      try {
        if (
          slide.elements.length > 0 &&
          looksBlockedByFingerprinting(
            canvas,
            host,
            RASTER_SCALE,
            slide.background?.type === "color" ? slide.background.color : "#ffffff",
          )
        ) {
          throw new DeckExportBlockedError();
        }

        const imageBytes = await canvasToJpegBytes(canvas);
        if (i > 0) pdf.addPage([PAGE_WIDTH_MM, PAGE_HEIGHT_MM], "landscape");
        // The browser has already JPEG-compressed these bytes. A unique alias skips jsPDF's image
        // hashing/dedup work and `NONE` avoids asking it to run another compression pass.
        pdf.addImage(
          imageBytes,
          "JPEG",
          0,
          0,
          PAGE_WIDTH_MM,
          PAGE_HEIGHT_MM,
          `tapiz-slide-${i}`,
          "NONE",
        );
      } finally {
        // 1280x720 RGBA is ~3.5 MB. Release it before React mounts the next slide.
        canvas.width = 1;
        canvas.height = 1;
        restoreCanvasClone(perSlideIgnored);
      }

      // Give input/paint a turn between pages so a long export does not monopolise Chrome's main
      // thread for tens of seconds and make the whole LMS appear frozen.
      await yieldToBrowser();
    }

    downloadBlob(pdf.output("blob"), fileName);
  } finally {
    restoreCanvasClone(ignoredSiblings);
    root.unmount();
    host.remove();
  }
}
