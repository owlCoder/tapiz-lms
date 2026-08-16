import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { C } from "../core/colors";
import {
  drawFooter,
  drawHeaderBrand,
  FONT,
  registerFonts,
} from "../helpers/pdf";
import type { AcademicCalendarBody } from "../schemas/academicCalendar.schema";
import { academicCalendarLabels } from "./academicCalendarLabels";

type Period = AcademicCalendarBody["calendar"]["periods"][number];
type Category = AcademicCalendarBody["calendar"]["categories"][number];
type RGB = [number, number, number];

const PRIORITY = [
  "non_working",
  "holiday",
  "make_up",
  "exam",
  "important",
  "enrollment",
  "custom",
  "teaching",
  "semester",
  "term",
];
const PAGE_MARGIN = 12;
const GRID_GAP = 8;

function hexToRgb(hex: string): RGB {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function tint(color: RGB, amount = 0.17): RGB {
  return color.map((channel) =>
    Math.round(255 - (255 - channel) * amount),
  ) as RGB;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function mondayOnOrBefore(date: Date): Date {
  const copy = new Date(date);
  const offset = (copy.getUTCDay() + 6) % 7;
  copy.setUTCDate(copy.getUTCDate() - offset);
  return copy;
}

function sundayOnOrAfter(date: Date): Date {
  const copy = new Date(date);
  const offset = (7 - copy.getUTCDay()) % 7;
  copy.setUTCDate(copy.getUTCDate() + offset);
  return copy;
}

function weeksBetween(start: Date, end: Date): Date[][] {
  const rows: Date[][] = [];
  for (
    let cursor = mondayOnOrBefore(start);
    cursor <= sundayOnOrAfter(end);
    cursor = new Date(cursor.getTime() + 7 * 86_400_000)
  ) {
    rows.push(
      Array.from(
        { length: 7 },
        (_, day) => new Date(cursor.getTime() + day * 86_400_000),
      ),
    );
  }
  return rows;
}

function periodForDay(periods: Period[], date: Date): Period | undefined {
  const day = isoDay(date);
  return periods
    .filter(
      (period) =>
        day >= period.startsAt.slice(0, 10) &&
        day <= period.endsAt.slice(0, 10),
    )
    .sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind))[0];
}

function categoryForPeriod(
  period: Period | undefined,
  categories: Category[],
): Category | undefined {
  if (!period) return undefined;
  return (
    categories.find((category) => category.key === period.categoryKey) ??
    categories.find((category) => category.key === period.kind)
  );
}

function shortDate(date: Date): string {
  return `${String(date.getUTCDate()).padStart(2, "0")}.${String(date.getUTCMonth() + 1).padStart(2, "0")}.`;
}

function drawInstitutionBrand(doc: jsPDF, body: AcademicCalendarBody): boolean {
  if (!body.facultyLogo || !body.universityName) return false;
  try {
    const tileX = PAGE_MARGIN + 5;
    const tileY = 14.5;
    const tileSize = 11;
    doc.setFillColor(...C.white);
    doc.setDrawColor(...C.primary100);
    doc.roundedRect(tileX, tileY, tileSize, tileSize, 2.4, 2.4, "FD");
    const image = doc.getImageProperties(body.facultyLogo);
    const scale = Math.min(8 / image.width, 8 / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    doc.addImage(
      body.facultyLogo,
      body.facultyLogo.startsWith("data:image/png") ? "PNG" : "JPEG",
      tileX + (tileSize - width) / 2,
      tileY + (tileSize - height) / 2,
      width,
      height,
    );
    doc.setFont(FONT, "normal");
    doc.setFontSize(6.7);
    doc.setTextColor(...C.gray500);
    doc.text(body.universityName, tileX + 15, 18.7, { maxWidth: 73 });
    doc.setFont(FONT, "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(...C.gray900);
    doc.text(body.facultyName, tileX + 15, 24.1, { maxWidth: 73 });
    return true;
  } catch {
    return false;
  }
}

function drawTitle(doc: jsPDF, body: AcademicCalendarBody): void {
  const t = academicCalendarLabels(body.locale);
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(...C.primary50);
  doc.setDrawColor(...C.primary100);
  doc.setLineWidth(0.25);
  doc.roundedRect(PAGE_MARGIN, 9, pageW - PAGE_MARGIN * 2, 22, 4, 4, "FD");
  const hasInstitutionBrand = drawInstitutionBrand(doc, body);
  if (!hasInstitutionBrand) drawHeaderBrand(doc, PAGE_MARGIN + 39, 20, "LMS");
  const dividerX = hasInstitutionBrand ? PAGE_MARGIN + 98 : PAGE_MARGIN + 45;
  const titleX = dividerX + 5;
  doc.setDrawColor(...C.primary200);
  doc.line(dividerX, 14.5, dividerX, 25.5);
  doc.setTextColor(...C.gray900);
  doc.setFont(FONT, "bold");
  doc.setFontSize(13.5);
  doc.text(t.title, titleX, 19.2);
  doc.setFont(FONT, "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...C.gray600);
  doc.text(
    hasInstitutionBrand ? t.generatedBy : body.facultyName,
    titleX,
    24.8,
  );
  doc.setDrawColor(...C.primary200);
  doc.setFillColor(...C.white);
  doc.roundedRect(pageW - PAGE_MARGIN - 33, 17.5, 28, 10, 3, 3, "FD");
  doc.setTextColor(...C.primary600);
  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.text(body.academicYear, pageW - PAGE_MARGIN - 19, 23.8, {
    align: "center",
  });
}

function drawCalendarGrid(
  doc: jsPDF,
  title: string,
  start: Date,
  end: Date,
  periods: Period[],
  categories: Category[],
  x: number,
  y: number,
  width: number,
  weekdays: string[],
): number {
  const weeks = weeksBetween(start, end);
  const body = weeks.map((week) => week.map(shortDate));
  const cardHeight = 10 + (weeks.length + 1) * 5.1;
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.gray200);
  doc.setLineWidth(0.22);
  doc.roundedRect(x, y - 5, width, cardHeight, 3, 3, "FD");
  doc.setFillColor(...C.primary300);
  doc.roundedRect(x + 3, y - 2.9, 1.4, 4.7, 0.7, 0.7, "F");
  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.gray800);
  doc.text(title.toUpperCase(), x + 7, y);
  autoTable(doc, {
    startY: y + 3,
    margin: {
      left: x + 3,
      right: doc.internal.pageSize.getWidth() - x - width + 3,
    },
    tableWidth: width - 6,
    head: [weekdays],
    body,
    theme: "grid",
    styles: {
      font: FONT,
      fontSize: 6.7,
      cellPadding: 1.15,
      halign: "center",
      valign: "middle",
      lineColor: C.gray300,
      lineWidth: 0.22,
      textColor: C.gray800,
    },
    headStyles: {
      fillColor: C.primary50,
      textColor: C.primary700,
      fontStyle: "bold",
      lineColor: C.primary200,
      lineWidth: 0.22,
    },
    didParseCell: (hook) => {
      if (hook.section !== "body") return;
      const date = weeks[hook.row.index]?.[hook.column.index];
      if (!date) return;
      const outsideRange = date < start || date > end;
      if (outsideRange) {
        hook.cell.styles.textColor = C.gray400;
        hook.cell.styles.fillColor = C.gray50;
        return;
      }
      const period = periodForDay(periods, date);
      const category = categoryForPeriod(period, categories);
      if (category)
        hook.cell.styles.fillColor = tint(
          hexToRgb(category.color),
          period?.kind === "exam" ? 0.34 : 0.22,
        );
      else if (date.getUTCDay() === 0) hook.cell.styles.fillColor = C.amber50;
      if (
        period?.kind === "exam" ||
        period?.kind === "non_working" ||
        period?.kind === "holiday"
      )
        hook.cell.styles.fontStyle = "bold";
    },
  });
  return Math.max(
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY,
    y - 5 + cardHeight,
  );
}

function drawLegend(
  doc: jsPDF,
  body: AcademicCalendarBody,
  x: number,
  y: number,
  width: number,
): number {
  const t = academicCalendarLabels(body.locale);
  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.gray800);
  doc.text(t.legend.toUpperCase(), x, y);
  let cursorX = x;
  let cursorY = y + 6;
  const maxX = x + width;
  for (const category of [...body.calendar.categories].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  )) {
    const label = category.isCustom
      ? category.label
      : (t.categories[category.key] ?? category.label);
    doc.setFont(FONT, "normal");
    doc.setFontSize(7);
    const itemW = 7 + doc.getTextWidth(label) + 7;
    if (cursorX + itemW > maxX) {
      cursorX = x;
      cursorY += 7;
    }
    doc.setFillColor(...hexToRgb(category.color));
    doc.roundedRect(cursorX, cursorY - 3.3, 4.5, 4.5, 1.1, 1.1, "F");
    doc.setTextColor(...C.gray700);
    doc.text(label, cursorX + 7, cursorY);
    cursorX += itemW;
  }
  return cursorY + 5;
}

function drawPeriodNotes(
  doc: jsPDF,
  body: AcademicCalendarBody,
  x: number,
  y: number,
  width: number,
): void {
  const t = academicCalendarLabels(body.locale);
  const categories = new Map(
    body.calendar.categories.map((category) => [category.key, category]),
  );
  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.gray800);
  doc.text(t.notes.toUpperCase(), x, y);
  let cursorY = y + 6;
  for (const period of [...body.calendar.periods].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  )) {
    if (period.kind === "semester" || period.kind === "teaching") continue;
    const category =
      categories.get(period.categoryKey) ?? categories.get(period.kind);
    if (category) {
      doc.setFillColor(...hexToRgb(category.color));
      doc.circle(x + 1.8, cursorY - 1.2, 1.1, "F");
    }
    doc.setFont(FONT, "bold");
    doc.setFontSize(7);
    doc.setTextColor(...C.gray800);
    doc.text(
      `${period.startsAt.slice(8, 10)}.${period.startsAt.slice(5, 7)}.${period.startsAt.slice(0, 4)}${period.startsAt.slice(0, 10) === period.endsAt.slice(0, 10) ? "" : ` - ${period.endsAt.slice(8, 10)}.${period.endsAt.slice(5, 7)}.${period.endsAt.slice(0, 4)}`}`,
      x + 5,
      cursorY,
    );
    doc.setFont(FONT, "normal");
    const nameX = x + 48;
    doc.text(
      doc.splitTextToSize(period.name, Math.max(35, width - 48))[0],
      nameX,
      cursorY,
    );
    cursorY += 5.2;
    if (cursorY > doc.internal.pageSize.getHeight() - 18) break;
  }
}

export function generateAcademicCalendarPdf(
  body: AcademicCalendarBody,
): Uint8Array {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
  registerFonts(doc);
  drawTitle(doc, body);
  const t = academicCalendarLabels(body.locale);
  const startYear = Number(body.academicYear.slice(0, 4));
  const pageW = doc.internal.pageSize.getWidth();
  const gridW = (pageW - PAGE_MARGIN * 2 - GRID_GAP) / 2;
  const periods: Period[] = [
    ...body.calendar.periods,
    ...body.calendar.blackouts.map((blackout) => ({
      ...blackout,
      academicYear: body.academicYear,
      kind: "non_working" as const,
      categoryKey: "non_working",
    })),
  ];
  const categories = body.calendar.categories;
  const teachingRanges = periods
    .filter(
      (period) => period.kind === "teaching" || period.kind === "semester",
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const winterStart =
    teachingRanges
      .find(
        (period) => new Date(period.startsAt).getUTCFullYear() === startYear,
      )
      ?.startsAt.slice(0, 10) ?? `${startYear}-11-01`;
  const summerStart =
    teachingRanges
      .find(
        (period) =>
          new Date(period.startsAt).getUTCFullYear() === startYear + 1 &&
          new Date(period.startsAt).getUTCMonth() >= 2,
      )
      ?.startsAt.slice(0, 10) ?? `${startYear + 1}-03-01`;
  const dayBeforeSummer = new Date(`${summerStart}T00:00:00.000Z`);
  dayBeforeSummer.setUTCDate(dayBeforeSummer.getUTCDate() - 1);
  const summerEndDate =
    periods
      .filter(
        (period) =>
          period.endsAt.slice(0, 10) < `${startYear + 1}-08-01` &&
          period.endsAt.slice(0, 10) >= summerStart,
      )
      .sort((a, b) => b.endsAt.localeCompare(a.endsAt))[0]
      ?.endsAt.slice(0, 10) ?? `${startYear + 1}-07-31`;
  const winterEnd = drawCalendarGrid(
    doc,
    t.winter,
    new Date(`${winterStart}T00:00:00.000Z`),
    dayBeforeSummer,
    periods,
    categories,
    PAGE_MARGIN,
    39,
    gridW,
    t.weekdays,
  );
  const summerEnd = drawCalendarGrid(
    doc,
    t.summer,
    new Date(`${summerStart}T00:00:00.000Z`),
    new Date(`${summerEndDate}T00:00:00.000Z`),
    periods,
    categories,
    PAGE_MARGIN + gridW + GRID_GAP,
    39,
    gridW,
    t.weekdays,
  );
  const detailsY = Math.max(winterEnd, summerEnd) + 10;
  const legendEnd = drawLegend(doc, body, PAGE_MARGIN, detailsY, gridW);
  drawPeriodNotes(doc, body, PAGE_MARGIN, legendEnd + 3, gridW);
  drawCalendarGrid(
    doc,
    t.examTerms,
    new Date(Date.UTC(startYear + 1, 7, 1)),
    new Date(Date.UTC(startYear + 1, 8, 30)),
    periods,
    categories,
    PAGE_MARGIN + gridW + GRID_GAP,
    detailsY,
    gridW,
    t.weekdays,
  );
  doc.setFont(FONT, "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(...C.gray500);
  doc.text(
    t.generatedBy,
    pageW - PAGE_MARGIN,
    doc.internal.pageSize.getHeight() - 8,
    { align: "right" },
  );
  drawFooter(doc, "Tapiz Labs");
  return Buffer.from(doc.output("arraybuffer")) as unknown as Uint8Array;
}
