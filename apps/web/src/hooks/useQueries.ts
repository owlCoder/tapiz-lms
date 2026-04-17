/**
 * Centralized React Query hooks.
 * All server-state fetching goes through here so caching, invalidation,
 * and stale-time config live in one place.
 */
import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { studentService } from "../services/studentService";
import { subjectService } from "../services/subjectService";
import { sessionService } from "../services/sessionService";
import { attendanceService } from "../services/attendanceService";
import { scoreSheetService } from "../services/scoreSheetService";
import { formService } from "../services/formService";
import { notificationService } from "../services/notificationService";
import { reportService } from "../services/reportService";
import type { Student } from "../models/students/Student";

// ─── Query Key Factory ────────────────────────────────────────────────────────

export const qk = {
  students:          ()               => ["students"]                         as const,
  studentMe:         ()               => ["students", "me"]                   as const,
  subjects:          ()               => ["subjects"]                         as const,
  subjectsMy:        ()               => ["subjects", "my"]                   as const,
  subjectsEnrolled:  ()               => ["subjects", "enrolled"]             as const,
  subjectStudents:   (id: number)     => ["subjects", id, "students"]         as const,
  subjectAssistants: (id: number)     => ["subjects", id, "assistants"]       as const,
  sessions:          (sid: number)    => ["sessions", sid]                    as const,
  sessionsActive:    (sid: number)    => ["sessions", sid, "active"]          as const,
  attendances:       (sid: number)    => ["attendances", sid]                 as const,
  attendanceStats:   (sid: number)    => ["attendances", sid, "stats"]        as const,
  attendanceMatrix:  (sid: number)    => ["attendances", sid, "matrix"]       as const,
  attendanceMy:      (sid: number)    => ["attendances", "my", sid]           as const,
  sheets:            (sid: number)    => ["sheets", sid]                      as const,
  sheet:             (id: number)     => ["sheet", id]                        as const,
  forms:             ()               => ["forms"]                            as const,
  form:              (id: number)     => ["forms", id]                        as const,
  formResponses:     (id: number)     => ["forms", id, "responses"]           as const,
  formPublic:        (token: string)  => ["forms", "public", token]           as const,
  notifications:     ()               => ["notifications"]                    as const,
  notifUnread:       ()               => ["notifications", "unread"]          as const,
  reportWeekly:      ()               => ["reports", "weekly"]                as const,
  reportMonthly:     ()               => ["reports", "monthly"]               as const,
  assistantProfile:  ()               => ["profile", "assistant"]             as const,
  studentProfile:    ()               => ["profile", "student"]               as const,
};

// ─── Students ─────────────────────────────────────────────────────────────────

export function useStudents(opts?: Partial<UseQueryOptions>) {
  return useQuery({
    queryKey: qk.students(),
    queryFn: () => studentService.getAll().then((r) => r.data),
    ...(opts as object),
  });
}

export function useStudentMe() {
  return useQuery({
    queryKey: qk.studentMe(),
    queryFn: () => studentService.getMe().then((r) => r.data),
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Student> }) =>
      studentService.update(id, data).then((r) => r.data),
    onSuccess: (updated) => {
      qc.setQueryData<Student[]>(qk.students(), (prev) =>
        prev?.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)),
      );
    },
  });
}

// ─── Subjects ─────────────────────────────────────────────────────────────────

export function useMySubjects() {
  return useQuery({
    queryKey: qk.subjectsMy(),
    queryFn: () => subjectService.getMy().then((r) => r.data),
  });
}

export function useAllSubjects() {
  return useQuery({
    queryKey: qk.subjects(),
    queryFn: () => subjectService.getAll().then((r) => r.data),
  });
}

export function useEnrolledSubjects() {
  return useQuery({
    queryKey: qk.subjectsEnrolled(),
    queryFn: () => subjectService.getEnrolled().then((r) => r.data),
  });
}

export function useSubjectStudents(subjectId: number | null) {
  return useQuery({
    queryKey: qk.subjectStudents(subjectId!),
    queryFn: () => subjectService.getStudents(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useSubjectAssistants(subjectId: number | null) {
  return useQuery({
    queryKey: qk.subjectAssistants(subjectId!),
    queryFn: () => subjectService.getAssistants(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export function useSessions(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sessions(subjectId!),
    queryFn: () => sessionService.getAll(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useActiveSessions(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sessionsActive(subjectId!),
    queryFn: () => sessionService.getActive(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
    staleTime: 15 * 1000, // active sessions need to be fresher
    refetchInterval: 30 * 1000,
  });
}

// ─── Attendance ───────────────────────────────────────────────────────────────

export function useAttendances(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendances(subjectId!),
    queryFn: () => attendanceService.getAll(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useAttendanceStats(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceStats(subjectId!),
    queryFn: () => attendanceService.getStats(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useAttendanceMatrix(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceMatrix(subjectId!),
    queryFn: () => attendanceService.getMatrix(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useMyAttendance(subjectId: number | null) {
  return useQuery({
    queryKey: qk.attendanceMy(subjectId!),
    queryFn: () => attendanceService.getMy(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

// ─── Score Sheets ─────────────────────────────────────────────────────────────

export function useSheets(subjectId: number | null) {
  return useQuery({
    queryKey: qk.sheets(subjectId!),
    queryFn: () => scoreSheetService.list(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useSheet(sheetId: number | null) {
  return useQuery({
    queryKey: qk.sheet(sheetId!),
    queryFn: () => scoreSheetService.get(sheetId!).then((r) => r.data),
    enabled: sheetId !== null,
    // Score sheets are edited frequently — keep stale time short
    staleTime: 30 * 1000,
  });
}

// ─── Forms ────────────────────────────────────────────────────────────────────

export function useForms() {
  return useQuery({
    queryKey: qk.forms(),
    queryFn: () => formService.list().then((r) => r.data),
  });
}

export function useForm(id: number | null) {
  return useQuery({
    queryKey: qk.form(id!),
    queryFn: () => formService.get(id!).then((r) => r.data),
    enabled: id !== null,
  });
}

export function useFormResponses(id: number | null) {
  return useQuery({
    queryKey: qk.formResponses(id!),
    queryFn: () => formService.getResponses(id!).then((r) => r.data),
    enabled: id !== null,
  });
}

export function usePublicForm(token: string | undefined) {
  return useQuery({
    queryKey: qk.formPublic(token!),
    queryFn: () => formService.getPublic(token!).then((r) => r.data),
    enabled: !!token,
    staleTime: 5 * 60 * 1000,
  });
}

// ─── Notifications ────────────────────────────────────────────────────────────

export function useNotifications(isStudent = false) {
  return useQuery({
    queryKey: qk.notifications(),
    queryFn: () => notificationService.getAll().then((r) => r.data),
    enabled: isStudent,
    staleTime: 30 * 1000,
    refetchInterval: isStudent ? 120 * 1000 : false,
  });
}

export function useUnreadCount(isStudent = false) {
  return useQuery({
    queryKey: qk.notifUnread(),
    queryFn: () => notificationService.getUnreadCount().then((r) => r.data.count),
    enabled: isStudent,
    staleTime: 30 * 1000,
    refetchInterval: isStudent ? 60 * 1000 : false,
  });
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export function useWeeklyReport() {
  return useQuery({
    queryKey: qk.reportWeekly(),
    queryFn: () => reportService.getWeekly().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}

export function useMonthlyReport() {
  return useQuery({
    queryKey: qk.reportMonthly(),
    queryFn: () => reportService.getMonthly().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });
}

// ─── Student Score View ───────────────────────────────────────────────────────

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
  columns: { id: number; name: string; type: string; maxPoints: number | null; position: number }[];
  row: { studentName: string | null; indexNumber: string | null; computedCells: Record<number, string> } | null;
}

export const studentScoreQk = {
  subjects: () => ["student-score", "subjects"] as const,
  sheet: (id: number) => ["student-score", "sheet", id] as const,
};

export function useStudentScoreSubjects() {
  return useQuery({
    queryKey: studentScoreQk.subjects(),
    queryFn: () => apiClient.get<StudentSubjectWithSheets[]>("/score-sheets/student/subjects").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
  });
}

export function useStudentSheetView(sheetId: number | null) {
  return useQuery({
    queryKey: studentScoreQk.sheet(sheetId!),
    queryFn: () => apiClient.get<StudentSheetView>(`/score-sheets/student/sheet/${sheetId}`).then((r) => r.data),
    enabled: sheetId !== null,
    staleTime: 2 * 60 * 1000,
  });
}

import apiClient from "../services/apiClient";

export function useAssistantProfile() {
  return useQuery({
    queryKey: qk.assistantProfile(),
    queryFn: () => apiClient.get("/auth/assistant-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
  });
}

export function useStudentProfile() {
  return useQuery({
    queryKey: qk.studentProfile(),
    queryFn: () => apiClient.get("/auth/student-profile").then((r) => r.data),
    staleTime: 2 * 60 * 1000,
  });
}
