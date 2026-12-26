import { Column } from "../../shared/models/Column";
import { exportRequestHeaders } from "../../lib/exportApi";
import { effectivePassThreshold } from "./scoreSheetCalculations";

export function currentAcademicYear(): string {
  const now = new Date();
  const y = now.getFullYear();
  return now.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

type ExportRow = {
  studentName?: string | null;
  indexNumber?: string | null;
  computedCells: Record<number, string>;
};

type ExportSheet = {
  name: string;
  academicYear: string;
  columns: Column[];
  rows: ExportRow[];
};

export async function exportScoreSheetPdf(
  sheet: ExportSheet,
  PDF_API: string,
  exportColumns?: string[],
  title?: string,
  printFriendly?: boolean,
): Promise<void> {
  const visCols = sheet.columns.filter(c => !c.isHidden);

  const response = await fetch(`${PDF_API}/api/pdf/scoresheet`, {
    method: "POST",
    headers: await exportRequestHeaders(),
    body: JSON.stringify({
      name: sheet.name,
      ...(title && title.trim() ? { title: title.trim() } : {}),
      academicYear: sheet.academicYear,
      ...(exportColumns && exportColumns.length > 0 ? { exportColumns } : {}),
      ...(printFriendly ? { printFriendly: true } : {}),

      columns: visCols.map(c => ({
        id: c.id,
        name: c.name,
        type: c.type,
        maxPoints: c.maxPoints ?? null,
        passThreshold: effectivePassThreshold(c),
        isHidden: false,
      })),

      rows: sheet.rows.map(r => ({
        studentName: r.studentName ?? "",
        indexNumber: r.indexNumber ?? "",
        computedCells: r.computedCells,
      })),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sheet.name}_${sheet.academicYear}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
