import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";

/**
 * Renders `.tapiz-doc-sheet-shell` to a downloadable PDF file entirely in the browser: no server
 * round-trip, no print dialog. `window.print()` (the earlier approach — see `documentPrint.css`)
 * cannot produce a one-click download, because the browser owns that dialog and its header/footer/
 * margin chrome; there is no CSS or JS hook to suppress it. Rasterizing the real DOM with
 * `html2canvas-pro` (not the unmaintained `html2canvas` — this fork actually resolves modern CSS
 * color functions/`color-mix()`, which the design system's tokens use throughout) and slicing the
 * result into jsPDF pages reproduces exactly what is on screen, at the cost of the exported text no
 * longer being selectable (a deliberate trade-off, not an oversight).
 *
 * `pageGuideTops` (already computed by `DocumentEditorTiptap`'s pagination-simulation pass, which
 * accounts for blocks pushed down so they don't straddle a page boundary) is reused as the slice
 * points, so this does not re-derive pagination math independently and risk disagreeing with what
 * the on-screen page-guide bands show. The guide bands themselves are painted into the captured
 * bitmap like any other on-screen element — callers must hide them before capture if they should not
 * appear in the exported pages.
 */
export async function exportDocumentPdf(params: {
  sheetEl: HTMLElement;
  pageGuideTops: number[];
  pageWidthMm: number;
  pageHeightMm: number;
  fileName: string;
}): Promise<void> {
  const { sheetEl, pageGuideTops, pageWidthMm, pageHeightMm, fileName } = params;

  // `pageGuideTops` is measured relative to `.tapiz-doc-flow`, not the captured `.tapiz-doc-sheet`
  // (which also includes the header band above the flow) — offset every boundary by the flow's own
  // position within the sheet so the slice points still land on the real page breaks.
  const flowEl = sheetEl.querySelector<HTMLElement>(".tapiz-doc-flow");
  const flowOffsetTop = flowEl ? flowEl.offsetTop : 0;

  sheetEl.classList.add("tapiz-doc-exporting");
  await new Promise((resolve) => requestAnimationFrame(resolve));

  let canvas: HTMLCanvasElement;
  try {
    canvas = await html2canvas(sheetEl, {
      // ~144 CSS-px/inch equivalent: crisp enough for on-screen reading and printing at normal
      // sizes without the runaway file size `scale: 2` (≈400 DPI-equivalent) produced — a 7-page
      // document came out at 54MB, unusable to download/email/attach.
      scale: 1.5,
      useCORS: true,
      backgroundColor: "#ffffff",
      height: sheetEl.scrollHeight,
      windowHeight: sheetEl.scrollHeight,
    });
  } finally {
    sheetEl.classList.remove("tapiz-doc-exporting");
  }

  const pxPerMm = canvas.width / pageWidthMm;
  const pageHeightPx = Math.round(pageHeightMm * pxPerMm);
  const scaleRatio = canvas.width / sheetEl.clientWidth;
  const boundariesPx = pageGuideTops.map((top) => Math.round((top + flowOffsetTop) * scaleRatio));
  const sliceStarts = [0, ...boundariesPx];

  const pdf = new jsPDF({
    orientation: pageWidthMm > pageHeightMm ? "landscape" : "portrait",
    unit: "mm",
    format: [pageWidthMm, pageHeightMm],
  });

  const sliceCanvas = document.createElement("canvas");
  const sliceCtx = sliceCanvas.getContext("2d");
  if (!sliceCtx) throw new Error("2d context unavailable");
  sliceCanvas.width = canvas.width;

  for (let i = 0; i < sliceStarts.length; i++) {
    const sliceStart = sliceStarts[i];
    const sliceEnd = i + 1 < sliceStarts.length ? sliceStarts[i + 1] : canvas.height;
    const sliceHeight = Math.min(pageHeightPx, sliceEnd - sliceStart, canvas.height - sliceStart);
    if (sliceHeight <= 0) continue;

    sliceCanvas.height = sliceHeight;
    sliceCtx.clearRect(0, 0, sliceCanvas.width, sliceHeight);
    sliceCtx.drawImage(canvas, 0, sliceStart, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

    if (i > 0) pdf.addPage([pageWidthMm, pageHeightMm], pageWidthMm > pageHeightMm ? "landscape" : "portrait");
    // JPEG, not PNG: a mostly-white text document compresses far better as JPEG (a few hundred KB
    // per page) than as lossless PNG (which was the actual cause of the 54MB file, not the scale
    // factor alone) — the 0.92 quality is visually indistinguishable from source for this content.
    const imgData = sliceCanvas.toDataURL("image/jpeg", 0.92);
    const renderedHeightMm = sliceHeight / pxPerMm;
    pdf.addImage(imgData, "JPEG", 0, 0, pageWidthMm, renderedHeightMm);
  }

  pdf.save(fileName);
}
