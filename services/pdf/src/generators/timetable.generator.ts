import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { drawPageHeader, drawFooter, tableHeadStyles, tableBodyStyles, tableAltRowStyles, registerFonts, FONT } from "../helpers/pdf";
import { C } from "@stative/service-kit/palette";
import type { TimetableBody, TimetableRow, TimetableNote } from "../schemas/timetable.schema";
import { timetableLabels, ALL_GROUPS_MARKER } from "./timetableLabels";

const TOP_MARGIN = 26;
const BOTTOM_MARGIN = 14;
const DAY_HEADER_H = 6;
const DAY_GAP = 3;
// Row heights at the font sizes / padding below, used only to decide page breaks up front.
const HEAD_ROW_H = 5;
const BODY_ROW_H = 4.6;
const SIDE_MARGIN = 8;

/**
 * The official FTN schedules fit a whole semester on a couple of sheets by running dense rows
 * rather than a spacious report layout. These override the shared table styles (which stay tuned
 * for the other, report-style exports) to match that density.
 */
const COMPACT_HEAD = { fontSize: 6.5, cellPadding: 0.9 } as const;
const COMPACT_BODY = { fontSize: 6.5, cellPadding: 0.9 } as const;

/**
 * Roman numeral for a semester number. Semesters run 1-12 in practice (8 undergraduate + master),
 * so the table covers the range rather than implementing general numeral conversion; anything
 * outside it falls back to the Arabic number instead of rendering wrong.
 */
const ROMAN_NUMERALS = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function romanSemester(semester: number): string {
  return ROMAN_NUMERALS[semester] ?? String(semester);
}

/**
 * Width of the header title as `drawPageHeader` renders it (13pt bold at x=9), so the badge can be
 * placed just after it. Measured rather than assumed because the title is translated.
 */
function titleWidth(doc: jsPDF, title: string): number {
  doc.setFont(FONT, "bold");
  doc.setFontSize(13);
  return doc.getTextWidth(title);
}

/**
 * Semester badge, drawn immediately after the title — the official schedules call the semester out
 * as their most prominent heading, and a multi-semester export is hard to navigate when the only
 * cue is a grey subtitle line. Sits left of the Tapiz brand mark (which `drawPageHeader` anchors at
 * `pageW - 9`), so it must not be placed on the right edge. Returns the badge's right edge so the
 * caller can lay out anything following it.
 */
function drawSemesterBadge(doc: jsPDF, x: number, centerY: number, semester: number, semesterWord: string): number {
  if (semester <= 0) return x;
  const numeral = romanSemester(semester);

  doc.setFont(FONT, "bold");
  doc.setFontSize(13);
  const numeralW = doc.getTextWidth(numeral);
  doc.setFontSize(6.5);
  const wordW = doc.getTextWidth(semesterWord.toUpperCase());

  const padX = 2.6;
  const gap = 1.6;
  const boxW = padX * 2 + numeralW + gap + wordW;
  const boxH = 9;

  doc.setFillColor(...C.primary);
  doc.roundedRect(x, centerY - boxH / 2, boxW, boxH, 1.4, 1.4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont(FONT, "bold");
  doc.text(numeral, x + padX, centerY + 0.2, { baseline: "middle" });

  doc.setFontSize(6.5);
  doc.text(semesterWord.toUpperCase(), x + padX + numeralW + gap, centerY + 0.5, { baseline: "middle" });

  return x + boxW;
}

/**
 * Cover page of standing notes — the legend/contact text a faculty publishes ahead of the schedule
 * itself (group-numbering conventions, room abbreviations, who to contact). Fully caller-supplied
 * so it can be edited without a code change; the generator only lays it out.
 */
function drawNotesPage(
  doc: jsPDF,
  t: ReturnType<typeof timetableLabels>,
  studyProgramLabel: string,
  academicYear: string,
  notesTitle: string | undefined,
  notes: TimetableNote[],
): void {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const left = 14;
  const contentW = pageW - left * 2;

  drawPageHeader(doc, pageW, notesTitle || t.notesTitle, `${studyProgramLabel} · ${academicYear}`);

  let y = 34;
  const ensureRoom = (needed: number): void => {
    if (y + needed <= pageH - 18) return;
    doc.addPage();
    y = 22;
  };

  for (const note of notes) {
    const style = note.style ?? "paragraph";
    if (style === "heading") {
      ensureRoom(12);
      y += 3;
      doc.setFont(FONT, "bold");
      doc.setFontSize(10);
      doc.setTextColor(...C.gray900);
      for (const line of doc.splitTextToSize(note.text, contentW)) {
        doc.text(line, left, y);
        y += 5.4;
      }
      y += 1.5;
      continue;
    }

    const bullet = style === "bullet";
    const indent = bullet ? 5 : 0;
    doc.setFont(FONT, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.gray700);
    const lines: string[] = doc.splitTextToSize(note.text, contentW - indent);
    ensureRoom(lines.length * 4.6 + 2);
    lines.forEach((line, i) => {
      if (bullet && i === 0) {
        doc.setFillColor(...C.primary);
        doc.circle(left + 1.4, y - 1.2, 0.8, "F");
        doc.setTextColor(...C.gray700);
      }
      doc.text(line, left + indent, y);
      y += 4.6;
    });
    y += 2.2;
  }
}

export function generateTimetablePdf(body: TimetableBody): Uint8Array {
  const { studyProgramLabel, academicYear, locale } = body;
  const t = timetableLabels(locale);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  registerFonts(doc);

  // Optional cover page carrying the faculty's standing notes (FTN opens its published schedules
  // with a page of legend/contact text). Omitted when the caller sends none, so a plain export
  // still starts directly on the first semester.
  const hasNotes = (body.notes?.length ?? 0) > 0 || (body.notesTitle ?? "") !== "";
  if (hasNotes) drawNotesPage(doc, t, studyProgramLabel, academicYear, body.notesTitle, body.notes ?? []);

  // One document can carry several semesters (`sections`); a single-semester request is the same
  // thing with one section. Each semester starts on its own page, as FTN publishes them.
  const sections = body.sections ?? [{ semester: body.semester ?? 1, rows: body.rows ?? [] }];
  sections.forEach((section, index) => {
    if (index > 0 || hasNotes) doc.addPage();
    drawSemester(doc, t, studyProgramLabel, academicYear, section.semester, section.rows);
  });

  drawFooter(doc);
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}

function drawSemester(
  doc: jsPDF,
  t: ReturnType<typeof timetableLabels>,
  studyProgramLabel: string,
  academicYear: string,
  semester: number,
  rows: TimetableRow[],
): void {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  // The semester moves out of the subtitle into the badge below, so it reads as a heading rather
  // than as one more grey detail among the program name and year.
  drawPageHeader(doc, pageW, t.title, `${studyProgramLabel} · ${academicYear}`);
  // Title is drawn at x=9; sit the badge a few mm past its right edge.
  drawSemesterBadge(doc, 9 + titleWidth(doc, t.title) + 5, 9.5, semester, t.semester);

  const sorted = [...rows].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));

  if (sorted.length === 0) {
    doc.setFontSize(9);
    doc.setFont(FONT, "normal");
    doc.setTextColor(...C.gray500);
    doc.text(t.empty, pageW / 2, 40, { align: "center" });
    return;
  }

  const byDay = new Map<number, TimetableRow[]>();
  for (const r of sorted) {
    const list = byDay.get(r.dayOfWeek) ?? [];
    list.push(r);
    byDay.set(r.dayOfWeek, list);
  }

  let y = TOP_MARGIN;
  for (const [dayOfWeek, dayRows] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
    // FTN prints each day as one uninterrupted block. Estimate the block's height and move it to
    // the next page whole rather than letting a day straddle a page break; only a day too tall to
    // ever fit alone (more rows than a full page holds) is allowed to split.
    const blockH = DAY_HEADER_H + HEAD_ROW_H + dayRows.length * BODY_ROW_H;
    const availableH = pageH - BOTTOM_MARGIN - y;
    const fullPageH = pageH - BOTTOM_MARGIN - TOP_MARGIN;
    if (blockH > availableH && blockH <= fullPageH) {
      doc.addPage();
      y = TOP_MARGIN;
    } else if (y + DAY_HEADER_H + HEAD_ROW_H + BODY_ROW_H > pageH - BOTTOM_MARGIN) {
      // Oversized day: at least keep its header with the first row instead of orphaning it.
      doc.addPage();
      y = TOP_MARGIN;
    }

    // Compact day bar rather than the shared `sectionTitle` (which reserves report-sized padding).
    doc.setFillColor(...C.gray100);
    doc.rect(SIDE_MARGIN, y, pageW - SIDE_MARGIN * 2, DAY_HEADER_H - 1, "F");
    doc.setFillColor(...C.primary);
    doc.rect(SIDE_MARGIN, y, 2, DAY_HEADER_H - 1, "F");
    doc.setFontSize(7.5);
    doc.setFont(FONT, "bold");
    doc.setTextColor(...C.gray800);
    doc.text((t.days[dayOfWeek] ?? String(dayOfWeek)).toUpperCase(), SIDE_MARGIN + 4, y + DAY_HEADER_H / 2 - 0.3, { baseline: "middle" });
    y += DAY_HEADER_H;

    const tableBody = dayRows.map((r) => [
      r.groupLabel === ALL_GROUPS_MARKER ? t.allGroups : r.groupLabel || "—",
      `${r.startTime}–${r.endTime}`,
      r.roomName || "—",
      t.sessionTypes[r.sessionType] ?? r.sessionType,
      r.subjectName,
      r.instructorNames || "—",
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: SIDE_MARGIN, right: SIDE_MARGIN, bottom: BOTTOM_MARGIN },
      head: [[t.columns.group, t.columns.time, t.columns.room, t.columns.sessionType, t.columns.subject, t.columns.instructor]],
      body: tableBody,
      // Portrait A4 leaves ~194mm of content width; the fixed columns take 76 and the subject
      // (auto) plus instructor share the rest, since those two are the ones that actually vary.
      columnStyles: {
        0: { cellWidth: 15, halign: "center" },
        1: { cellWidth: 20, halign: "center" },
        2: { cellWidth: 20, halign: "center" },
        3: { cellWidth: 17, halign: "center" },
        5: { cellWidth: 46 },
      },
      headStyles: { ...tableHeadStyles, ...COMPACT_HEAD },
      bodyStyles: { ...tableBodyStyles, ...COMPACT_BODY },
      alternateRowStyles: tableAltRowStyles,
      styles: { font: FONT, ...COMPACT_BODY },
      theme: "grid",
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + DAY_GAP;
  }
}
