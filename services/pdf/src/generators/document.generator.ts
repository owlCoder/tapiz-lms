import { jsPDF } from "jspdf";
import { registerFonts } from "../helpers/pdf";
import { renderTiptapDoc } from "../helpers/tiptapToPdf";
import type { DocumentPdfBody } from "../schemas/document.schema";
import { drawDocumentFooter, drawDocumentHeader } from "./documentHelpers";

const MARGIN_MM: Record<string, number> = { narrow: 12, normal: 18, wide: 25 };
const SIZE_FORMAT: Record<string, string> = { A4: "a4", Letter: "letter" };

export function generateDocumentPdf(body: DocumentPdfBody): Uint8Array {
  const orientation = body.pageConfig?.orientation ?? "portrait";
  const format      = SIZE_FORMAT[body.pageConfig?.size ?? "A4"] ?? "a4";
  const marginX     = MARGIN_MM[body.pageConfig?.margin ?? "normal"] ?? 18;

  const doc = new jsPDF({ orientation, unit: "mm", format });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  const startY = drawDocumentHeader(doc, pageW, body.title || "Dokument", body.header, body.showTitle ?? false, marginX);
  renderTiptapDoc(doc, body.content, startY, marginX);
  drawDocumentFooter(doc, body.footer);

  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
