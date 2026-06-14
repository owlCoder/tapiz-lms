import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C, type RGB } from "../core/colors";
import { formatDate } from "../helpers/text";
import {
  drawPageHeader, drawFooter, kpiCards, sectionTitle, fillRect,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { SessionsBody } from "../schemas/sessions.schema";
import type { SessionStats } from "../services/sessions.service";

const SESSION_COLORS: RGB[] = [C.primary, C.blue, C.emerald, C.amber];

export function generateSessionsPdf(
  body: SessionsBody,
  stats: SessionStats,
): Uint8Array {
  const { subjectName, sessions } = body;
  const { total, typeEntries } = stats;

  const doc   = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    "Lista termina",
    subjectName,
  );
  let y = 32;

  const kpiData = [
    { label: "Ukupno termina", value: String(total), color: C.primary },
    ...typeEntries.slice(0, 3).map(([type, count]) => ({
      label: type,
      value: String(count),
      color: C.blue,
    })),
  ];
  while (kpiData.length < 4) kpiData.push({ label: "", value: "", color: C.gray200 });
  y = kpiCards(doc, pageW, y, kpiData.slice(0, 4));

  if (typeEntries.length > 0) {
    sectionTitle(doc, y, "Raspodela po tipu termina");
    y += 8;

    const labelColW = 38;
    const pctColW   = 10;
    const barStartX = 12 + labelColW;
    const barEndX   = pageW - 12 - pctColW - 2;
    const barAreaW  = barEndX - barStartX;
    const barH      = 6;
    const gap       = 5;
    const barMidY   = (row: number) => row + barH / 2 + 0.5;

    typeEntries.forEach(([type, count], i) => {
      const pct   = total > 0 ? count / total : 0;
      const fillW = Math.max(2, pct * barAreaW);
      const color = SESSION_COLORS[i % 4]!;

      doc.setFontSize(7.5);
      doc.setFont(FONT, "normal");
      doc.setTextColor(...C.gray700);
      doc.text(type, barStartX - 3, barMidY(y), { align: "right" });

      fillRect(doc, barStartX, y, barAreaW, barH, C.gray100);
      fillRect(doc, barStartX, y, fillW, barH, color);

      if (fillW > 12) {
        doc.setFontSize(6.5);
        doc.setFont(FONT, "bold");
        doc.setTextColor(...C.white);
        doc.text(`${count}`, barStartX + fillW - 2, barMidY(y), { align: "right" });
      }

      doc.setFontSize(6.5);
      doc.setFont(FONT, "normal");
      doc.setTextColor(...C.gray500);
      doc.text(`${Math.round(pct * 100)}%`, pageW - 12, barMidY(y), { align: "right" });

      y += barH + gap;
    });

    y += 4;
  }

  if (sessions.length > 0) {
    if (y > 200) {
      doc.addPage();
      drawPageHeader(doc, pageW, "Lista termina (nastavak)", subjectName);
      y = 32;
    }

    sectionTitle(doc, y, "Pregled svih termina");
    y += 6;

    const tableRows = sessions
      .slice()
      .sort((a, b) => a.sessionNumber - b.sessionNumber)
      .map((s) => [
        String(s.sessionNumber),
        s.sessionType,
        formatDate(s.date),
      ]);

    autoTable(doc, {
      startY: y,
      head: [["Br.", "Tip termina", "Datum kreiranja"]],
      body: tableRows,
      headStyles: tableHeadStyles,
      bodyStyles: tableBodyStyles,
      alternateRowStyles: tableAltRowStyles,
      columnStyles: {
        0: { cellWidth: 14, halign: "center", fontStyle: "bold" },
        1: { cellWidth: "auto" },
        2: { cellWidth: 40, halign: "center" },
      },
      didParseCell: (data) => {
        if (data.section !== "body" || data.column.index !== 1) return;
        const type = data.cell.text[0];
        const idx  = typeEntries.findIndex(([t]) => t === type);
        const color = SESSION_COLORS[idx % 4] ?? C.gray500;
        data.cell.styles.textColor = color;
        data.cell.styles.fontStyle = "bold";
      },
      margin: { left: 12, right: 12 },
    });
  }

  drawFooter(doc, "Tapiz Sessions");

  const slug     = subjectName.toLowerCase().replace(/\s+/g, "_");
  const filename = `termini_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`;
  void filename;

  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
