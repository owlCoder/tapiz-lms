import ExcelJS from "exceljs";
import { C, argb } from "../core/colors";
import type { RegistrationRow } from "../schemas/examRegistrations.schema";
import { BRAND } from "@stative/service-kit/brand";
import { addPrintFooter } from "../core/printFooter";

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("sr-RS", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export async function generateExamRegistrationsExcel(
  termName: string,
  subjectName: string,
  examAt: string,
  registrations: RegistrationRow[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRAND.product;
  workbook.company = BRAND.company;
  workbook.created = new Date();

  const ws = workbook.addWorksheet("Prijavljeni", {
    views: [{ state: "frozen", ySplit: 2 }],
  });

  const hasSeats = registrations.some((r) => r.seatNumber != null);
  const columns = hasSeats
    ? ["Termin", "Broj indeksa", "Ime", "Prezime", "Sedište"]
    : ["Termin", "Broj indeksa", "Ime", "Prezime"];

  const titleRow = ws.addRow([`${termName} · ${subjectName} · ${formatDateTime(examAt)}`]);
  titleRow.height = 28;
  const titleCell = titleRow.getCell(1);
  titleCell.font = { name: "Calibri", bold: true, size: 14, color: { argb: argb(C.primary!) } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.primary50!) } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.mergeCells(1, 1, 1, columns.length);

  const headerRow = ws.addRow(columns);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", bold: true, size: 10, color: { argb: argb(C.gray700!) } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.gray50!) } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: argb(C.gray200!) } },
      bottom: { style: "medium", color: { argb: argb(C.primary!) } },
      left: { style: "thin", color: { argb: argb(C.gray200!) } },
      right: { style: "thin", color: { argb: argb(C.gray200!) } },
    };
  });

  // Grouped by assigned slot, matching the legacy oral-exam schedule layout: a merged
  // "Termin" header row per time slot, students listed under it. Unassigned students
  // group under a blank/"Nedodeljeno" heading, sorted first.
  const sorted = [...registrations].sort((a, b) => {
    if (a.assignedSlotAt === b.assignedSlotAt) return 0;
    if (!a.assignedSlotAt) return -1;
    if (!b.assignedSlotAt) return 1;
    return a.assignedSlotAt.localeCompare(b.assignedSlotAt);
  });

  let currentSlotKey: string | null | undefined;
  sorted.forEach((r) => {
    if (r.assignedSlotAt !== currentSlotKey) {
      currentSlotKey = r.assignedSlotAt;
      const groupRow = ws.addRow([r.assignedSlotAt ? formatDateTime(r.assignedSlotAt) : "Nedodeljeno"]);
      groupRow.height = 20;
      const groupCell = groupRow.getCell(1);
      groupCell.font = { name: "Calibri", bold: true, size: 10, color: { argb: argb(C.primary700!) } };
      groupCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.emerald50!) } };
      groupCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      ws.mergeCells(groupRow.number, 1, groupRow.number, columns.length);
    }

    const dataRow = ws.addRow(
      hasSeats
        ? ["", r.indexNumber, r.firstName, r.lastName, r.seatNumber ?? ""]
        : ["", r.indexNumber, r.firstName, r.lastName],
    );
    dataRow.height = 18;
    dataRow.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10 };
      cell.alignment = { vertical: "middle", horizontal: "left" };
      cell.border = {
        top: { style: "thin", color: { argb: argb(C.gray200!) } },
        bottom: { style: "thin", color: { argb: argb(C.gray200!) } },
        left: { style: "thin", color: { argb: argb(C.gray200!) } },
        right: { style: "thin", color: { argb: argb(C.gray200!) } },
      };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(C.emerald50!) } };
    });
  });

  ws.getColumn(1).width = 24;
  ws.getColumn(2).width = 16;
  ws.getColumn(3).width = 18;
  ws.getColumn(4).width = 22;
  if (hasSeats) ws.getColumn(5).width = 12;

  addPrintFooter(workbook);
  return workbook.xlsx.writeBuffer();
}
