import apiClient from "./apiClient";

export interface SheetColumn {
  id: number;
  name: string;
  type: "text" | "number" | "formula";
  formula: string | null;
  position: number;
  maxPoints: number | null;
  isHidden: boolean;
}

export interface SheetRow {
  id: number;
  position: number;
  studentId: number | null;
  studentName: string | null;
  indexNumber: string | null;
  transferredFromYear: string | null;
  computedCells: Record<number, string>;
}

export interface SheetSummary {
  id: number;
  name: string;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
  columns: SheetColumn[];
}

export interface SheetFull extends SheetSummary {
  rows: SheetRow[];
}

export const scoreSheetService = {
  list: (subjectId: number) =>
    apiClient.get<SheetSummary[]>(`/score-sheets?subjectId=${subjectId}`),
  get: (sheetId: number) =>
    apiClient.get<SheetFull>(`/score-sheets/${sheetId}`),
  create: (subjectId: number, name: string, academicYear: string) =>
    apiClient.post<SheetSummary>("/score-sheets", { subjectId, name, academicYear }),
  rename: (sheetId: number, name: string) =>
    apiClient.patch(`/score-sheets/${sheetId}/rename`, { name }),
  delete: (sheetId: number) =>
    apiClient.delete(`/score-sheets/${sheetId}`),
  addColumn: (sheetId: number, name: string, type: string, maxPoints?: number | null, formula?: string | null) =>
    apiClient.post<SheetColumn>(`/score-sheets/${sheetId}/columns`, { name, type, maxPoints, formula }),
  updateColumn: (colId: number, updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>) =>
    apiClient.patch(`/score-sheets/columns/${colId}`, updates),
  reorderColumns: (sheetId: number, orderedIds: number[]) =>
    apiClient.post(`/score-sheets/${sheetId}/columns/reorder`, { orderedIds }),
  deleteColumn: (colId: number) =>
    apiClient.delete(`/score-sheets/columns/${colId}`),
  addRow: (sheetId: number, studentName?: string, indexNumber?: string, studentId?: number) =>
    apiClient.post<SheetRow>(`/score-sheets/${sheetId}/rows`, { studentName: studentName ?? null, indexNumber: indexNumber ?? null, studentId: studentId ?? null }),
  deleteRow: (rowId: number) =>
    apiClient.delete(`/score-sheets/rows/${rowId}`),
  setCell: (rowId: number, columnId: number, value: string) =>
    apiClient.put("/score-sheets/cells", { rowId, columnId, value }),
  importStudents: (sheetId: number) =>
    apiClient.post<{ added: number }>(`/score-sheets/${sheetId}/import-students`, {}),
  transfer: (sourceSheetId: number, targetSheetId: number, columnMapping: { sourceColId: number; targetColId: number }[]) =>
    apiClient.post<{ transferred: number }>("/score-sheets/transfer", { sourceSheetId, targetSheetId, columnMapping }),
};
