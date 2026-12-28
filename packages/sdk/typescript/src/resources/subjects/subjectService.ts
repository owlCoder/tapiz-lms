import apiClient from "../../client/apiClient";
import { assistantsApi } from "../../client/assistantsApi";
import type { ApiSuccessBody } from "../../contracts/success/apiSuccess.types";
import type { Subject } from "../../shared/models/Subject";
import { StudentSubject } from "../../shared/models/StudentSubject";
import { Student } from "../../shared/models/Student";
import { PageResult } from "../../types/pagination";

export interface SubjectAssistant {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isOwner: boolean;
}

export interface AssistantSearchResult {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface SubjectFromTemplateResult {
  subject: Subject;
  sheetCloned: boolean;
  clonedColumnCount: number;
  columnCloneIncomplete: boolean;
  copiedAssistantCount: number;
  copiedMaterialCount: number;
  copiedSyllabusWeekCount: number;
  copiedSheetCount: number;
  copiedQuizCount: number;
  copiedFormCount: number;
  copiedPostTemplateCount: number;
}

export interface SubjectTemplateCopyOptions {
  copySyllabus?: boolean;
  copyScoreSheet?: boolean;
  copyQuizzes?: boolean;
  copyForms?: boolean;
  copyMaterials?: boolean;
  copyPostTemplates?: boolean;
  shiftDeadlines?: boolean;
}

/** Everything a new subject takes over from an existing one, by name instead of by position. */
export interface SubjectFromTemplatePayload extends SubjectTemplateCopyOptions {
  templateSubjectId: number;
  name: string;
  code: string;
  academicYear: string;
  absenceThreshold?: number;
  smer?: string;
  studyProgramId?: number | null;
  sessionTypeLimits?: Record<string, number>;
  weeklyHours?: Record<string, number>;
  minAttendancePct?: number | null;
  qrRotateIntervalSec?: number | null;
  allowSelfEnrollment?: boolean;
  copyAssistantIds?: number[];
}

export interface SubjectTemplatePreview {
  syllabusWeeks: number;
  scoreSheets: number;
  scoreColumns: number;
  quizzes: number;
  forms: number;
  materials: number;
  postTemplates: number;
  assistants: number;
  deadlineShiftDays: number;
}

export interface SubjectStorageUsage {
  scope: string;
  limitBytes: number | null;
  usedBytes: number;
  freeBytes: number | null;
  usedPct: number | null;
  softThresholdPct: number;
  state: "ok" | "warning" | "exceeded";
}

export const subjectService = {
  getAll: () => apiClient.get<Subject[]>("/subjects"),
  getMy: () => apiClient.get<Subject[]>("/subjects/my"),
  getEnrolled: () => apiClient.get<Subject[]>("/subjects/enrolled"),
  getInactive: () => apiClient.get<Subject[]>("/subjects/my/inactive"),
  getStudents: (subjectId: number) =>
    apiClient.get<StudentSubject[]>(`/subjects/${subjectId}/students`),
  getStudentsPaged: (
    subjectId: number,
    page: number,
    limit: number,
    filters?: { smer?: string; enrollmentYear?: number; search?: string },
  ) =>
    apiClient
      .get<PageResult<StudentSubject>>(`/subjects/${subjectId}/students/paged`, { params: { page, limit, ...filters } })
      .then((r) => r.data),
  getAvailableStudents: (
    subjectId: number,
    page: number,
    limit: number,
    filters?: { smer?: string; enrollmentYear?: number; search?: string },
  ) =>
    apiClient
      .get<PageResult<Student>>(`/subjects/${subjectId}/available-students`, { params: { page, limit, ...filters } })
      .then((r) => r.data),

  create: (name: string, code: string, academicYear: string, absenceThreshold: number, smer?: string, sessionTypeLimits?: Record<string, number>, minAttendancePct?: number | null, weeklyHours?: Record<string, number>, studyProgramId?: number | null, qrRotateIntervalSec?: number | null) =>
    apiClient.post<Subject>("/subjects", { name, code, academicYear, absenceThreshold, smer, sessionTypeLimits, minAttendancePct, weeklyHours, studyProgramId, qrRotateIntervalSec }),

  createFromTemplate: (
    templateSubjectId: number,
    name: string,
    code: string,
    academicYear: string,
    absenceThreshold: number,
    copyAssistantIds: number[],
    smer?: string,
    sessionTypeLimits?: Record<string, number>,
    copyMaterials?: boolean,
    minAttendancePct?: number | null,
    copyOptions?: SubjectTemplateCopyOptions,
  ) =>
    apiClient.post<SubjectFromTemplateResult>("/subjects/from-template", {
      templateSubjectId, name, code, academicYear, absenceThreshold, smer, sessionTypeLimits, copyAssistantIds, copyMaterials, minAttendancePct, ...copyOptions,
    }),

  createFromSubject: (payload: SubjectFromTemplatePayload) =>
    apiClient.post<SubjectFromTemplateResult>("/subjects/from-template", payload),

  previewTemplate: (templateSubjectId: number, academicYear: string) =>
    apiClient.get<SubjectTemplatePreview>(`/subjects/from-template/${templateSubjectId}/preview`, { params: { academicYear } })
      .then((response) => response.data),

  update: (
    id: number,
    data: Partial<{ name: string; code: string; smer: string; academicYear: string; absenceThreshold: number; sessionTypeLimits: Record<string, number>; weeklyHours: Record<string, number>; minAttendancePct: number | null; qrRotateIntervalSec: number | null; allowSelfEnrollment: boolean; studyProgramId: number | null }>,
  ) => apiClient.patch<Subject>(`/subjects/${id}`, data),

  deactivate: (id: number) => apiClient.delete(`/subjects/${id}`),
  activate: (id: number) => apiClient.patch<Subject>(`/subjects/${id}/activate`, {}),

  reorder: (orderedIds: number[]) =>
    apiClient.patch<void>("/subjects/reorder", { orderedIds }),

  enrollStudent: (subjectId: number, studentId: number) =>
    apiClient.post(`/subjects/${subjectId}/enroll`, { studentId }),
  enrollStudentBulk: (subjectId: number, studentIds: number[]) =>
    apiClient.post<ApiSuccessBody & { enrolled: number; duplicates: number }>(
      `/subjects/${subjectId}/enroll-bulk`,
      { studentIds },
    ),
  unenrollStudent: (subjectId: number, studentId: number) =>
    apiClient.delete(`/subjects/${subjectId}/enroll/${studentId}`),

  enroll: (subjectId: number, studentId: number) =>
    apiClient.post(`/subjects/${subjectId}/enroll`, { studentId }),
  unenroll: (subjectId: number, studentId: number) =>
    apiClient.delete(`/subjects/${subjectId}/enroll/${studentId}`),
  getAssistants: (subjectId: number) =>
    apiClient.get<SubjectAssistant[]>(`/subjects/${subjectId}/assistants`),
  addAssistant: (subjectId: number, assistantId: number) =>
    apiClient.post(`/subjects/${subjectId}/assistants`, { assistantId }),
  removeAssistant: (subjectId: number, assistantId: number) =>
    apiClient.delete(`/subjects/${subjectId}/assistants/${assistantId}`),

  getBrowsable: () => apiClient.get<Subject[]>("/subjects/browsable"),
  selfEnroll: (subjectId: number) => apiClient.post(`/subjects/${subjectId}/self-enroll`, {}),
  selfUnenroll: (subjectId: number) => apiClient.delete(`/subjects/${subjectId}/self-enroll`),
  enrollByCode: (code: string) => apiClient.post<{ message: string }>("/subjects/enroll-by-code", { code }),
  regenerateEnrollCode: (subjectId: number) =>
    apiClient.post<{ enrollCode: string }>(`/subjects/${subjectId}/enroll-code`, {}).then((r) => r.data),

  getStorageUsage: (subjectId: number) =>
    apiClient.get<SubjectStorageUsage>(`/subjects/${subjectId}/storage-usage`).then((r) => r.data),

  getAllAssistants: () => assistantsApi.assistantGetAll(),

  searchAssistantByEmail: async (email: string): Promise<AssistantSearchResult | null> => {
    const res = await assistantsApi.assistantGetAll();
    return res.data.find((a) => a.email.toLowerCase() === email.toLowerCase()) ?? null;
  },
};
