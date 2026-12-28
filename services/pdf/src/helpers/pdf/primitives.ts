import { jsPDF } from "jspdf";
import type { RGB } from "@stative/service-kit/palette";

export function fillRect(
  doc: jsPDF,
  x: number, y: number, w: number, h: number,
  fill: RGB,
): void {
  doc.setFillColor(...fill);
  doc.rect(x, y, w, h, "F");
}

export function strokeRect(
  doc: jsPDF,
  x: number, y: number, w: number, h: number,
  stroke: RGB,
  lineWidth = 0.3,
): void {
  doc.setDrawColor(...stroke);
  doc.setLineWidth(lineWidth);
  doc.rect(x, y, w, h, "S");
}
