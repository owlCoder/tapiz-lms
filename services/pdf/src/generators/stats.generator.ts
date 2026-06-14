import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import {
  drawPageHeader, drawFooter, kpiCards, progressBar,
  sessionBars, sectionTitle, fillRect, strokeRect,
  tableHeadStyles, tableBodyStyles, tableAltRowStyles,
  registerFonts, FONT,
} from "../helpers/pdf";
import type { StatsBody } from "../schemas/stats.schema";
import type { AttendanceSummary } from "../services/stats.service";

export function generateStatsPdf(body: StatsBody, summary: AttendanceSummary): Uint8Array {
  const { stats, subject } = body;
  const { avgPct, passing, enrolledCount, attendanceRequired } = summary;
  const perStudent  = stats.perStudent;
  const perSession  = stats.perSession;
  const totalSessions = stats.totalSessions;

  const doc   = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();

  drawPageHeader(
    doc, pageW,
    "Statistike prisustva",
    `${subject.name} (${subject.code})`,
  );
  let y = 32;

  y = kpiCards(doc, pageW, y, [
    { label: "Upisanih studenata",    value: String(enrolledCount),   color: C.primary },
    { label: "Termina odrzano",       value: String(totalSessions),   color: C.blue },
    { label: "Prosecno prisustvo",    value: `${avgPct}%`,            color: avgPct >= attendanceRequired ? C.emerald : C.amber },
    { label: `Ispunili ${attendanceRequired}%`, value: `${passing}/${perStudent.length}`, color: passing === perStudent.length ? C.emerald : C.red },
  ]);

  y += 2;
  fillRect(doc, 9, y, pageW - 18, 28, C.white);
  strokeRect(doc, 9, y, pageW - 18, 28, C.gray200);

  doc.setFontSize(9);
  doc.setFont(FONT, "bold");
  doc.setTextColor(...C.gray800);
  doc.text("Ukupno prisustvo", 14, y + 7);

  const badgeText  = avgPct >= attendanceRequired ? "Prosek ispunjava normu" : `Prosek ispod ${attendanceRequired}%`;
  const badgeColor = avgPct >= attendanceRequired ? C.emerald : C.amber;
  const badgeBg    = avgPct >= attendanceRequired ? C.emerald50 : C.amber50;
  const tw = doc.getTextWidth(badgeText);
  fillRect(doc, pageW - 9 - tw - 6, y + 3, tw + 6, 5, badgeBg);
  doc.setFontSize(6.5);
  doc.setTextColor(...badgeColor);
  doc.setFont(FONT, "bold");
  doc.text(badgeText, pageW - 9 - 3, y + 6.5, { align: "right" });

  progressBar(doc, 14, y + 13, pageW - 28, avgPct, attendanceRequired);
  y += 34;

  if (perSession.length > 0) {
    sectionTitle(doc, y, "Prisustvo po terminu");
    y += 8;
    fillRect(doc, 9, y, pageW - 18, 48, C.white);
    strokeRect(doc, 9, y, pageW - 18, 48, C.gray200);
    y += 8;
    y = sessionBars(doc, pageW, y, perSession, enrolledCount);
    y += 6;
  }

  if (perStudent.length > 0) {
    if (y > 200) {
      doc.addPage();
      drawPageHeader(doc, pageW, "Statistike prisustva (nastavak)", "");
      y = 32;
    }
    sectionTitle(doc, y, "Prisustvo po studentu");
    y += 6;

    const bodyRows = perStudent.map((s) => {
      const count  = Number(s.count ?? 0);
      const p      = totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0;
      const status = (totalSessions - count) <= (subject.absenceThreshold ?? 0) ? "Ispunio" : "Nije ispunio";
      return [
        `${s.lastName ?? ""} ${s.firstName ?? ""}`,
        `${s.smer ?? ""} ${s.indexNumber ?? ""}/${s.enrollmentYear ?? ""}`,
        `${count}/${totalSessions}`,
        `${p}%`,
        status,
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [["Student", "Indeks", "Prisustvo", "%", "Status"]],
      body: bodyRows,
      headStyles: tableHeadStyles,
      bodyStyles: tableBodyStyles,
      alternateRowStyles: tableAltRowStyles,
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 34, font: FONT, fontSize: 7 },
        2: { cellWidth: 22, halign: "center" },
        3: { cellWidth: 16, halign: "center", fontStyle: "bold" },
        4: { cellWidth: "auto", halign: "center" },
      },
      didParseCell: (data) => {
        if (data.section !== "body") return;
        if (data.column.index === 4) {
          const ok = data.cell.text[0] === "Ispunio";
          data.cell.styles.textColor = ok ? C.emerald : C.red;
          data.cell.styles.fillColor = ok ? C.emerald50 : C.red50;
          data.cell.styles.fontStyle = "bold";
        }
        if (data.column.index === 3) {
          const pct = parseInt(data.cell.text[0]);
          if (pct >= attendanceRequired)  data.cell.styles.textColor = C.emerald;
          else if (pct >= 50)             data.cell.styles.textColor = C.amber;
          else                            data.cell.styles.textColor = C.red;
        }
      },
      margin: { left: 12, right: 12 },
    });
  }

  drawFooter(doc, "Tapiz Stats");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
