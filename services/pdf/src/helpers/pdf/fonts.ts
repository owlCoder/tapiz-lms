import { jsPDF } from "jspdf";
import {
  DEJAVU_SANS_BOLD_BASE64,
  DEJAVU_SANS_ITALIC_BASE64,
  DEJAVU_SANS_REGULAR_BASE64,
} from "../../assets/dejavuFonts";

export const FONT = "DejaVuSans";

export function registerFonts(doc: jsPDF): void {
  // No "Identity-H" encoding: that mode is for 2-byte CID CJK fonts. Forcing it on
  // a Latin TTF breaks autoTable's per-character width measurement for Latin
  // Extended-A codepoints (č/ć/š/ž/đ), inserting bogus spacing around them.
  doc.addFileToVFS("DejaVuSans.ttf", DEJAVU_SANS_REGULAR_BASE64);
  doc.addFont("DejaVuSans.ttf", FONT, "normal");
  doc.addFileToVFS("DejaVuSans-Bold.ttf", DEJAVU_SANS_BOLD_BASE64);
  doc.addFont("DejaVuSans-Bold.ttf", FONT, "bold");
  doc.addFileToVFS("DejaVuSans-Oblique.ttf", DEJAVU_SANS_ITALIC_BASE64);
  doc.addFont("DejaVuSans-Oblique.ttf", FONT, "italic");
  doc.setFont(FONT, "normal");
}
