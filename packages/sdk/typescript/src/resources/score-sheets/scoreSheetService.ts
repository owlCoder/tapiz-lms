// API calls for score sheet CRUD, cell editing, and column reordering.
import { Column } from "../../shared/models/Column";
import { SheetFull } from "../../shared/models/SheetFull";
import { SheetRow } from "../../shared/models/SheetRow";
import { SheetSummary } from "../../shared/models/SheetSummary";
import { ScoreDistribution } from "../../shared/models/ScoreDistribution";
import apiClient from "../../client/apiClient";

export const scoreSheetService = {
  studentSubjects: () => apiClient.get<StudentSubjectWithSheets[]>("/score-sheets/student/subjects"),
  studentSheet: (sheetId: number) => apiClient.get<StudentSheetView>(`/score-sheets/student/sheet/${sheetId}`),
  list: (subjectId: number) =>
    apiClient.get<SheetSummary[]>(`/score-sheets?subjectId=${subjectId}`),

  get: (sheetId: number) =>
    apiClient.get<SheetFull>(`/score-sheets/${sheetId}`),

  create: (subjectId: number, name: string, academicYear: string) =>
    apiClient.post<SheetSummary>("/score-sheets", { subjectId, name, academicYear }),

  rename: (sheetId: number, name: string) =>
    apiClient.patch(`/score-sheets/${sheetId}/rename`, { name }),

  addColumn: (sheetId: number, name: string, type: string, maxPoints?: number | null, passThreshold?: number | null, formula?: string | null) =>
    apiClient.post<Column>(`/score-sheets/${sheetId}/columns`, { name, type, maxPoints, passThreshold, formula }),

  updateColumn: (colId: number, updates: Partial<Pick<Column, "name" | "maxPoints" | "passThreshold" | "formula" | "isHidden" | "studentVisible" | "releaseAt">>) =>
    apiClient.patch(`/score-sheets/columns/${colId}`, updates),

  reorderColumns: (sheetId: number, orderedIds: number[]) =>
    apiClient.post(`/score-sheets/${sheetId}/columns/reorder`, { orderedIds }),

  deleteColumn: (colId: number) =>
    apiClient.delete(`/score-sheets/columns/${colId}`),

  addRow: (sheetId: number, studentName?: string, indexNumber?: string, studentId?: number) =>
    apiClient.post<SheetRow>(`/score-sheets/${sheetId}/rows`, {
      studentName: studentName ?? null,
      indexNumber: indexNumber ?? null,
      studentId: studentId ?? null,
    }),

  deleteRow: (rowId: number) =>
    apiClient.delete(`/score-sheets/rows/${rowId}`),

  setCell: (rowId: number, columnId: number, value: string) =>
    apiClient.put("/score-sheets/cells", { rowId, columnId, value }),

  importStudents: (sheetId: number) =>
    apiClient.post<{ added: number; updated: number }>(`/score-sheets/${sheetId}/import-students`, {}),

  updateRow: (rowId: number, data: { studentName?: string | null; indexNumber?: string | null }) =>
    apiClient.patch(`/score-sheets/rows/${rowId}`, data),

  transfer: (sourceSheetId: number, targetSheetId: number, columnMapping: { sourceColId: number; targetColId: number }[], studentIds?: number[]) =>
    apiClient.post<{ transferred: number }>("/score-sheets/transfer", { sourceSheetId, targetSheetId, columnMapping, ...(studentIds !== undefined ? { studentIds } : {}) }),

  copyColumns: (sheetId: number, sourceSheetId: number) =>
    apiClient.post<{ copied: number; skipped: number }>(`/score-sheets/${sheetId}/copy-columns`, { sourceSheetId }),

  lock: (sheetId: number) =>
    apiClient.patch(`/score-sheets/${sheetId}/lock`, {}),

  unlock: (sheetId: number) =>
    apiClient.patch(`/score-sheets/${sheetId}/unlock`, {}),

  /** Who changed which point and when, newest first. */
  changes: (sheetId: number) =>
    apiClient.get<ScoreChange[]>(`/score-sheets/${sheetId}/changes`),

  getDistribution: (sheetId: number, columnId?: number) =>
    apiClient.get<ScoreDistribution>(
      `/score-sheets/${sheetId}/distribution${columnId ? `?columnId=${columnId}` : ""}`,
    ),
};

export interface ScoreChange {
  id: number;
  rowId: number;
  columnId: number;
  columnName: string;
  indexNumber: string | null;
  studentName: string | null;
  oldValue: string | null;
  newValue: string | null;
  source: "manual" | "import" | "transfer" | "quiz";
  changedByName: string | null;
  changedAt: string;
}

export interface StudentSubjectWithSheets {
  subject: { id: number; name: string; code: string; absenceThreshold: number };
  sheets: { id: number; name: string; academicYear: string }[];
}

export interface StudentSheetView {
  sheetId: number;
  sheetName: string;
  academicYear: string;
  subjectName: string;
  subjectCode: string;
  columns: { id: number; name: string; type: string; maxPoints: number | null; passThreshold: number | null; position: number }[];
  row: { studentName: string | null; indexNumber: string | null; computedCells: Record<number, string> } | null;
}
