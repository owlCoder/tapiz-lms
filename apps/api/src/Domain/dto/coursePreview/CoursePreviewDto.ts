export type CoursePreviewTargetType = "student" | "group" | "direction";
export type CoursePreviewItemKind = "material" | "quiz" | "activity" | "syllabus";
export type CoursePreviewItemStatus = "visible" | "locked" | "scheduled" | "expired" | "hidden" | "mixed";
export type CoursePreviewReason =
  | "published"
  | "draft"
  | "opens_later"
  | "window_active"
  | "window_closed"
  | "upload_not_open"
  | "upload_closed"
  | "always_visible"
  | "varies_by_student";

export interface CoursePreviewViewerDto {
  id: number;
  label: string;
  group: number | null;
  direction: string;
}

export interface CoursePreviewViewerOptionsDto {
  students: CoursePreviewViewerDto[];
  groups: number[];
  directions: Array<{ value: string; label: string }>;
}

export interface CoursePreviewRequestDto {
  asOf: string;
  target: CoursePreviewTargetType;
  studentId?: number;
  group?: number;
  direction?: string;
}

export interface CoursePreviewTargetDto {
  type: CoursePreviewTargetType;
  label: string;
  studentCount: number;
}

export interface CoursePreviewItemDto {
  kind: CoursePreviewItemKind;
  id: number;
  title: string;
  status: CoursePreviewItemStatus;
  reason: CoursePreviewReason;
  availableFrom: string | null;
  availableUntil: string | null;
  affectedStudentCount: number;
  linkedVisibleCount: number | null;
  linkedHiddenCount: number | null;
}

export interface CoursePreviewResultDto {
  subject: { id: number; name: string; code: string; academicYear: string };
  asOf: string;
  target: CoursePreviewTargetDto;
  summary: {
    visible: number;
    locked: number;
    scheduled: number;
    expired: number;
    hidden: number;
    mixed: number;
  };
  items: CoursePreviewItemDto[];
}
