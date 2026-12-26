import { jsPDF } from "jspdf";
import html2canvas from "html2canvas-pro";
import { BRAND } from "../../../../config/brand";

const JPEG_QUALITY = 0.88;

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => value ? resolve(value) : reject(new Error("Failed to encode document page")),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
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
 * Captures the editor's WYSIWYG sheet and writes one fixed-size PDF page per physical editor sheet.
 *
 * `pageGuideTops` now represents physical page starts (pageHeight, 2*pageHeight, ...), not the end
 * of each page's text area. That distinction matters: slicing at the old content boundary removed
 * page N's bottom margin and page N+1's top margin from the bitmap, exactly reproducing the clipped
 * page starts that were visible in the editor.
 */
export async function exportDocumentPdf(params: {
  sheetEl: HTMLElement;
  pageGuideTops: number[];
  pageWidthMm: number;
  pageHeightMm: number;
  fileName: string;
}): Promise<void> {
  const { sheetEl, pageGuideTops, pageWidthMm, pageHeightMm, fileName } = params;
  const pageCount = Math.max(1, pageGuideTops.length + 1);

  // Export is independent from the user's editor zoom. Collapsing the visual inter-page gap keeps
  // the capture as N contiguous physical pages; the dark editor canvas is never part of the bitmap.
  const previousInlineZoom = sheetEl.style.getPropertyValue("zoom");
  sheetEl.style.setProperty("zoom", "1");
  sheetEl.classList.add("tapiz-doc-exporting");
  await nextPaint();

  const cssPxPerMm = sheetEl.clientWidth / pageWidthMm;
  const physicalPageHeightCssPx = pageHeightMm * cssPxPerMm;
  const captureHeightCssPx = Math.ceil(physicalPageHeightCssPx * pageCount);

  let canvas: HTMLCanvasElement;
  try {
    canvas = await html2canvas(sheetEl, {
      // A4 at scale 1.25 is already comfortably above screen resolution while avoiding the large
      // full-document RGBA allocation of the former 1.5x capture.
      scale: 1.25,
      useCORS: true,
      backgroundColor: "#ffffff",
      height: captureHeightCssPx,
      windowHeight: captureHeightCssPx,
      logging: false,
      // Page backgrounds are editor chrome. The capture's own white background is the paper; hiding
      // these absolute boxes also avoids baking their on-screen 32px positions into a gap-free PDF.
      ignoreElements: (element) => element.classList?.contains("tapiz-doc-page-backgrounds") ?? false,
    });
  } finally {
    sheetEl.classList.remove("tapiz-doc-exporting");
    if (previousInlineZoom) sheetEl.style.setProperty("zoom", previousInlineZoom);
    else sheetEl.style.removeProperty("zoom");
  }

  const pxPerMm = canvas.width / pageWidthMm;
  const pageHeightPx = Math.round(pageHeightMm * pxPerMm);
  /*
   * Off for the same reason as the deck export (`exportDeckPdf.ts`): every page is added as
   * already-JPEG bytes, and jsPDF's `compress` runs a pure-JS zlib Deflate over those streams.
   * Entropy-coded data does not deflate, so the pass costs main-thread seconds and a full extra
   * copy of each image while saving essentially nothing.
   */
  const pdf = new jsPDF({
    orientation: pageWidthMm > pageHeightMm ? "landscape" : "portrait",
    unit: "mm",
    format: [pageWidthMm, pageHeightMm],
    compress: false,
  });
  pdf.setProperties({ creator: `${BRAND.product}. ${BRAND.poweredBy}` });
  pdf.setFontSize(6);
  pdf.setTextColor(95);

  const sliceCanvas = document.createElement("canvas");
  const sliceCtx = sliceCanvas.getContext("2d");
  if (!sliceCtx) {
    canvas.width = 1;
    canvas.height = 1;
    throw new Error("2d context unavailable");
  }
  sliceCanvas.width = canvas.width;

  try {
    for (let i = 0; i < pageCount; i++) {
      const sliceStart = i * pageHeightPx;
      const sliceHeight = Math.min(pageHeightPx, canvas.height - sliceStart);
      if (sliceHeight <= 0) break;

      sliceCanvas.height = pageHeightPx;
      sliceCtx.fillStyle = "#ffffff";
      sliceCtx.fillRect(0, 0, sliceCanvas.width, pageHeightPx);
      sliceCtx.drawImage(
        canvas,
        0,
        sliceStart,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight,
      );

      const imageBytes = await canvasToJpegBytes(sliceCanvas);
      if (i > 0) pdf.addPage([pageWidthMm, pageHeightMm], pageWidthMm > pageHeightMm ? "landscape" : "portrait");
      pdf.addImage(
        imageBytes,
        "JPEG",
        0,
        0,
        pageWidthMm,
        pageHeightMm,
        `tapiz-doc-page-${i}`,
        "NONE",
      );
      // Inside the bottom margin, which is at least 8 mm, so it never covers the author's text.
      pdf.text(BRAND.poweredBy, pageWidthMm / 2, pageHeightMm - 2.5, { align: "center" });
    }

    downloadBlob(pdf.output("blob"), fileName);
  } finally {
    sliceCanvas.width = 1;
    sliceCanvas.height = 1;
    canvas.width = 1;
    canvas.height = 1;
  }
}
