import { jsPDF } from "jspdf";
import {
  DEJAVU_SANS_BOLD_BASE64,
  DEJAVU_SANS_ITALIC_BASE64,
  DEJAVU_SANS_REGULAR_BASE64,
} from "../../assets/dejavuFonts";

export const FONT = "DejaVuSans";

export function registerFonts(doc: jsPDF): void {
  doc.addFileToVFS("DejaVuSans.ttf", DEJAVU_SANS_REGULAR_BASE64);
  doc.addFont("DejaVuSans.ttf", FONT, "normal", undefined, "Identity-H");
  doc.addFileToVFS("DejaVuSans-Bold.ttf", DEJAVU_SANS_BOLD_BASE64);
  doc.addFont("DejaVuSans-Bold.ttf", FONT, "bold", undefined, "Identity-H");
  doc.addFileToVFS("DejaVuSans-Oblique.ttf", DEJAVU_SANS_ITALIC_BASE64);
  doc.addFont("DejaVuSans-Oblique.ttf", FONT, "italic", undefined, "Identity-H");
  doc.setFont(FONT, "normal");
}
