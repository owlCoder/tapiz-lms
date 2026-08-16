import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";

/** 96 CSS px/inch, same conversion `slidePrint.css` already documents for the deck's @page size. */
const PAGE_WIDTH_MM = 508;
const PAGE_HEIGHT_MM = 285.75;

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

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [PAGE_WIDTH_MM, PAGE_HEIGHT_MM] });

  for (let i = 0; i < pageEls.length; i++) {
    // scale: 2 (≈400 DPI-equivalent for a 1920x1080 slide) produced multi-MB pages; 1.5 stays crisp
    // for on-screen/projector viewing at a fraction of the size (see the same note in
    // `exportDocumentPdf.ts`, which hit a 54MB file at scale: 2 on a 7-page document).
    const canvas = await html2canvas(pageEls[i], { scale: 1.5, useCORS: true, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/png");
    if (i > 0) pdf.addPage([PAGE_WIDTH_MM, PAGE_HEIGHT_MM], "landscape");
    pdf.addImage(imgData, "PNG", 0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM);
  }

  pdf.save(fileName);
}
