import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";

/** Standard 16:9 presentation page: 13.333 x 7.5 in. */
const PAGE_WIDTH_MM = 338.6667;
const PAGE_HEIGHT_MM = 190.5;
/**
 * SlideCanvas is already 1920x1080 CSS px. At the standard 13.333-inch PDF width, scale=1 is
 * effectively 144 DPI, so a 1.5x capture only creates 2.25x more pixels without improving the
 * useful print density.
 */
const RASTER_SCALE = 1;
const JPEG_QUALITY = 0.82;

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
 * portaled onto `document.body`) into its own jsPDF page. Each slide is processed and released before
 * the next one starts so the exporter never retains a stack of large RGBA canvases in Chrome.
 *
 * The PDF stores the browser-produced JPEG bytes directly. This is intentionally not PNG: a deck
 * dominated by text/shapes still produces a full 1920x1080 bitmap per page, and lossless PNG pages
 * made the 28-slide identity-check deck reach roughly 374 MB.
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
    const canvas = await html2canvas(pageEls[i], {
      scale: RASTER_SCALE,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    try {
      const imageBytes = await canvasToJpegBytes(canvas);
      if (i > 0) pdf.addPage([PAGE_WIDTH_MM, PAGE_HEIGHT_MM], "landscape");
      pdf.addImage(imageBytes, "JPEG", 0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM);
    } finally {
      // Drop the backing store immediately. 1920x1080 RGBA is ~8 MB before encoder/browser copies.
      canvas.width = 1;
      canvas.height = 1;
    }
  }

  pdf.save(fileName);
}
