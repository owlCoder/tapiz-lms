// React Query hooks for score sheets and student score views.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import apiClient from "@tapizlabs/sdk/client";
import { qk, studentScoreQk } from "../../../shared/queryKeys";

export function useSheets(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sheets(subjectId!),
    queryFn: () => scoreSheetService.list(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useSheet(sheetId: number | null, opts?: { refetchIntervalMs?: number | false }) {
  return useQuery({
    queryKey: qk.sheet(sheetId!),
    queryFn: () => scoreSheetService.get(sheetId!).then((r) => r.data),
    enabled: sheetId !== null,
    staleTime: 30 * 1000,
    refetchInterval: opts?.refetchIntervalMs ?? false,
    placeholderData: keepPreviousData,
  });
}

export function useScoreDistribution(sheetId: number | null, columnId?: number) {
  return useQuery({
    queryKey: qk.scoreSheetDistribution(sheetId!, columnId),
    queryFn: () => scoreSheetService.getDistribution(sheetId!, columnId).then((r) => r.data),
    enabled: sheetId !== null,
    staleTime: 10 * 60 * 1000, // matches backend cache TTL
  });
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

export function useStudentScoreSubjects() {
  return useQuery({
    queryKey: studentScoreQk.subjects(),
    queryFn: () =>
      apiClient.get<StudentSubjectWithSheets[]>("/score-sheets/student/subjects").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
  });
}

export function useStudentSheetView(sheetId: number | null) {
  return useQuery({
    queryKey: studentScoreQk.sheet(sheetId!),
    queryFn: () =>
      apiClient.get<StudentSheetView>(`/score-sheets/student/sheet/${sheetId}`).then((r) => r.data),
    enabled: sheetId !== null,
    staleTime: 2 * 60 * 1000,
  });
}
