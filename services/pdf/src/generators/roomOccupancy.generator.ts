import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { drawPageHeader, drawFooter, tableHeadStyles, tableBodyStyles, tableAltRowStyles, registerFonts, FONT } from "../helpers/pdf";
import { C } from "@stative/service-kit/palette";
import type { RoomOccupancyBody, OccupancyRoom } from "../schemas/roomOccupancy.schema";
import { timetableLabels, ALL_GROUPS_MARKER } from "./timetableLabels";

const TOP_MARGIN = 26;
const BOTTOM_MARGIN = 14;
const SIDE_MARGIN = 14;
const ROOM_HEADER_H = 9;
const ROOM_GAP = 4;
// Row heights at the font sizes below, used only to decide page breaks up front.
const HEAD_ROW_H = 5;
const BODY_ROW_H = 4.6;

const COMPACT = { fontSize: 6.5, cellPadding: 0.9 } as const;

/** Short weekday label for the day column — the full name would dominate a narrow cell. */
function shortDay(dayLabel: string): string {
  return dayLabel.slice(0, 3).toUpperCase();
}

function utilizationOf(room: OccupancyRoom, weeklyCapacityHours: number): { hours: number; pct: number } {
  const hours = room.sessions.reduce((sum, s) => sum + s.schoolHours, 0);
  return { hours, pct: weeklyCapacityHours > 0 ? Math.round((hours / weeklyCapacityHours) * 100) : 0 };
}

/**
 * Utilization bar colour. Deliberately three flat bands rather than a gradient: the report is read
 * to answer "which rooms have room left", and a band is easier to scan than a shade.
 */
function utilizationColor(pct: number): readonly [number, number, number] {
  if (pct >= 80) return C.primary;
  if (pct >= 40) return C.primary300;
  return C.gray400;
}

export function generateRoomOccupancyPdf(body: RoomOccupancyBody): Uint8Array {
  const { studyProgramLabel, academicYear, locale, semester, weeklyCapacityHours, rooms } = body;
  const t = timetableLabels(locale);
  const o = t.occupancy;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const contentW = pageW - SIDE_MARGIN * 2;

  const subtitle = semester != null
    ? `${studyProgramLabel} · ${semester}. ${t.semester} · ${academicYear}`
    : `${studyProgramLabel} · ${academicYear}`;
  drawPageHeader(doc, pageW, o.title, subtitle);

  // Busiest rooms first — the point of the report is spotting pressure and spare capacity.
  const sorted = [...rooms].sort((a, b) =>
    utilizationOf(b, weeklyCapacityHours).hours - utilizationOf(a, weeklyCapacityHours).hours
    || a.name.localeCompare(b.name));

  let y = TOP_MARGIN;

  // ── Summary table: every room on one page, before the per-room detail.
  const summaryBody = sorted.map((room) => {
    const { hours, pct } = utilizationOf(room, weeklyCapacityHours);
    return [
      room.name,
      o.roomType[room.roomType] ?? room.roomType,
      room.capacity != null ? String(room.capacity) : "—",
      String(hours),
      `${pct}%`,
    ];
  });

  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.gray800);
  doc.text(o.summary, SIDE_MARGIN, y + 3);
  y += 6;

  autoTable(doc, {
    startY: y,
    margin: { left: SIDE_MARGIN, right: SIDE_MARGIN, bottom: BOTTOM_MARGIN },
    head: [[o.title, "", o.capacity, o.hoursPerWeek, o.utilization]],
    body: summaryBody,
    columnStyles: {
      0: { cellWidth: 40 },
      1: { cellWidth: 34 },
      2: { cellWidth: 22, halign: "center" },
      3: { cellWidth: 24, halign: "center" },
      4: { cellWidth: 24, halign: "center" },
    },
    headStyles: { ...tableHeadStyles, ...COMPACT },
    bodyStyles: { ...tableBodyStyles, ...COMPACT },
    alternateRowStyles: tableAltRowStyles,
    styles: { font: FONT, ...COMPACT },
    theme: "grid",
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + ROOM_GAP + 2;

  // ── Per-room detail.
  for (const room of sorted) {
    const { hours, pct } = utilizationOf(room, weeklyCapacityHours);
    const sessions = [...room.sessions].sort((a, b) =>
      a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));

    const blockH = ROOM_HEADER_H + HEAD_ROW_H + Math.max(1, sessions.length) * BODY_ROW_H;
    const fullPageH = pageH - BOTTOM_MARGIN - TOP_MARGIN;
    if (blockH > pageH - BOTTOM_MARGIN - y && blockH <= fullPageH) {
      doc.addPage();
      y = TOP_MARGIN;
    } else if (y + ROOM_HEADER_H + HEAD_ROW_H + BODY_ROW_H > pageH - BOTTOM_MARGIN) {
      doc.addPage();
      y = TOP_MARGIN;
    }

    // Room header: name on the left, hours/utilization on the right, with a utilization bar.
    doc.setFillColor(...C.gray100);
    doc.rect(SIDE_MARGIN, y, contentW, ROOM_HEADER_H - 1, "F");
    doc.setFillColor(...utilizationColor(pct));
    doc.rect(SIDE_MARGIN, y, 2, ROOM_HEADER_H - 1, "F");

    doc.setFont(FONT, "bold");
    doc.setFontSize(8);
    doc.setTextColor(...C.gray900);
    doc.text(room.name, SIDE_MARGIN + 4.5, y + (ROOM_HEADER_H - 1) / 2, { baseline: "middle" });

    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...C.gray600);
    const typeLabel = o.roomType[room.roomType] ?? room.roomType;
    const seats = room.capacity != null ? ` · ${room.capacity} ${o.capacity}` : "";
    doc.text(`${typeLabel}${seats}`, SIDE_MARGIN + 4.5 + doc.getTextWidth(room.name) + 8, y + (ROOM_HEADER_H - 1) / 2, { baseline: "middle" });

    // Utilization bar + figure, right-aligned.
    const barW = 26;
    const barX = pageW - SIDE_MARGIN - barW - 20;
    const barY = y + (ROOM_HEADER_H - 1) / 2 - 1.2;
    doc.setFillColor(...C.gray200);
    doc.roundedRect(barX, barY, barW, 2.4, 0.6, 0.6, "F");
    if (pct > 0) {
      doc.setFillColor(...utilizationColor(pct));
      doc.roundedRect(barX, barY, Math.max(1, (barW * Math.min(pct, 100)) / 100), 2.4, 0.6, 0.6, "F");
    }
    doc.setFont(FONT, "bold");
    doc.setFontSize(7);
    doc.setTextColor(...C.gray800);
    doc.text(`${hours} ${o.hoursPerWeek} · ${pct}%`, pageW - SIDE_MARGIN, y + (ROOM_HEADER_H - 1) / 2, {
      align: "right", baseline: "middle",
    });

    y += ROOM_HEADER_H;

    if (sessions.length === 0) {
      doc.setFont(FONT, "normal");
      doc.setFontSize(7);
      doc.setTextColor(...C.gray500);
      doc.text(o.unused, SIDE_MARGIN + 4.5, y + 3.5);
      y += 7 + ROOM_GAP;
      continue;
    }

    autoTable(doc, {
      startY: y,
      margin: { left: SIDE_MARGIN, right: SIDE_MARGIN, bottom: BOTTOM_MARGIN },
      head: [["", t.columns.time, t.columns.group, t.columns.sessionType, t.columns.subject]],
      body: sessions.map((s) => [
        shortDay(t.days[s.dayOfWeek] ?? String(s.dayOfWeek)),
        `${s.startTime}–${s.endTime}`,
        s.groupLabel === ALL_GROUPS_MARKER ? t.allGroups : s.groupLabel || "—",
        t.sessionTypes[s.sessionType] ?? s.sessionType,
        s.subjectName,
      ]),
      columnStyles: {
        0: { cellWidth: 12, halign: "center" },
        1: { cellWidth: 22, halign: "center" },
        2: { cellWidth: 16, halign: "center" },
        3: { cellWidth: 18, halign: "center" },
      },
      headStyles: { ...tableHeadStyles, ...COMPACT },
      bodyStyles: { ...tableBodyStyles, ...COMPACT },
      alternateRowStyles: tableAltRowStyles,
      styles: { font: FONT, ...COMPACT },
      theme: "grid",
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + ROOM_GAP;
  }

  drawFooter(doc);
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
