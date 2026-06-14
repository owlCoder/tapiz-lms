import { jsPDF } from "jspdf";
import { registerFonts } from "../helpers/pdf";
import { renderTiptapDoc } from "../helpers/tiptapToPdf";
import type { DocumentPdfBody } from "../schemas/document.schema";
import { drawDocumentFooter, drawDocumentHeader } from "./documentHelpers";

export function generateDocumentPdf(body: DocumentPdfBody): Uint8Array {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  const startY = drawDocumentHeader(doc, pageW, body.title || "Dokument", body.header, body.showTitle ?? false);
  renderTiptapDoc(doc, body.content, startY);
  drawDocumentFooter(doc, body.footer);

  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
