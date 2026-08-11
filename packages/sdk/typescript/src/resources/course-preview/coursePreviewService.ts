import apiClient from "../../client/apiClient";

export type CoursePreviewTargetType = "student" | "group" | "direction";
export type CoursePreviewStatus = "visible" | "locked" | "scheduled" | "expired" | "hidden" | "mixed";

export interface CoursePreviewViewer {
  id: number;
  label: string;
  group: number | null;
  direction: string;
}

export interface CoursePreviewViewerOptions {
  students: CoursePreviewViewer[];
  groups: number[];
  directions: Array<{ value: string; label: string }>;
}

export interface CoursePreviewQuery {
  asOf: string;
  target: CoursePreviewTargetType;
  studentId?: number;
  group?: number;
  direction?: string;
}

export interface CoursePreviewItem {
  kind: "material" | "quiz" | "activity" | "syllabus";
  id: number;
  title: string;
  status: CoursePreviewStatus;
  reason:
    | "published"
    | "draft"
    | "opens_later"
    | "window_active"
    | "window_closed"
    | "upload_not_open"
    | "upload_closed"
    | "always_visible"
    | "varies_by_student";
  availableFrom: string | null;
  availableUntil: string | null;
  affectedStudentCount: number;
  linkedVisibleCount: number | null;
  linkedHiddenCount: number | null;
}

export interface CoursePreviewResult {
  subject: { id: number; name: string; code: string; academicYear: string };
  asOf: string;
  target: { type: CoursePreviewTargetType; label: string; studentCount: number };
  summary: Record<CoursePreviewStatus, number>;
  items: CoursePreviewItem[];
}

export const coursePreviewService = {
  viewers: (subjectId: number) =>
    apiClient.get<CoursePreviewViewerOptions>(`/course-preview/subjects/${subjectId}/viewers`),
  preview: (subjectId: number, query: CoursePreviewQuery) =>
    apiClient.get<CoursePreviewResult>(`/course-preview/subjects/${subjectId}`, { params: query }),
};
