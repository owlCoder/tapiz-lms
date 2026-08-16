import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";

/** 96 CSS px/inch, same conversion `slidePrint.css` already documents for the deck's @page size. */
const PAGE_WIDTH_MM = 508;
const PAGE_HEIGHT_MM = 285.75;
const RASTER_SCALE = 1.5;
const JPEG_QUALITY = 0.9;

/**
 * Encodes through Blob rather than `toDataURL`: base64 duplicates the whole page bitmap in JS
 * memory, which is exactly the spike that hurts lower-memory clients during a long deck export.
 */
async function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => value ? resolve(value) : reject(new Error("Failed to encode slide image")),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Rasterizes every `.tapiz-deck-print-page` (rendered by `DeckPrintLayer`, one per slide, already
 * portaled onto `document.body`) into its own jsPDF page. No flow/pagination math needed here, unlike
 * Docs' `exportDocumentPdf` — each slide is already a fixed DECK_CANVAS_WIDTH x DECK_CANVAS_HEIGHT
 * box, so one slide is naturally one page.
 *
 * Same client-side-only, no-print-dialog rationale as Docs: `window.print()` cannot produce a
 * one-click download or suppress the browser's own header/footer/margin chrome.
 */
export async function exportDeckPdf(pageEls: HTMLElement[], fileName: string): Promise<void> {
  if (pageEls.length === 0) return;

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [PAGE_WIDTH_MM, PAGE_HEIGHT_MM],
    compress: true,
  });

  for (let i = 0; i < pageEls.length; i++) {
    // Keep the 2880x1620 capture (144 DPI at the exported 20-inch-wide page) for sharp text, but
    // store it as a high-quality JPEG. Passing PNG here made jsPDF keep an enormous page image: the
    // 28-slide identity-check deck reached ~374 MB even though its `.tapizdeck` archive was ~41 KB.
    const canvas = await html2canvas(pageEls[i], {
      scale: RASTER_SCALE,
      useCORS: true,
      backgroundColor: "#ffffff",
    });

    try {
      const imageBytes = await canvasToJpegBytes(canvas);
      if (i > 0) pdf.addPage([PAGE_WIDTH_MM, PAGE_HEIGHT_MM], "landscape");
      pdf.addImage(imageBytes, "JPEG", 0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM, undefined, "FAST");
    } finally {
      // Release the backing RGBA bitmap before rendering the next slide. A 2880x1620 canvas alone
      // is ~18 MB before browser/encoder copies, so retaining several at once quickly hurts 8 GB
      // machines with Chrome already consuming a large working set.
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  pdf.save(fileName);
}
