export interface ActivityAttachmentDto {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface SubmissionFileDto {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface SubmissionDto {
  id: number;
  studentId: number;
  studentName: string;
  indexNumber: string;
  smer: string;
  enrollmentYear: number;
  score: number | null;
  comment: string | null;
  submittedAt: Date;
  files: SubmissionFileDto[];
}

export interface MySubmissionDto {
  id: number;
  score: number | null;
  comment: string | null;
  submittedAt: Date;
  files: SubmissionFileDto[];
}

/** One ungraded practical submission, aggregated across every activity the assistant owns — grading queue source item. */
export interface UngradedSubmissionDto {
  submissionId: number;
  activityId: number;
  activityTitle: string;
  subjectId: number;
  subjectName: string;
  studentId: number;
  studentName: string;
  submittedAt: Date;
  deadline: Date | null;
}

export interface PracticalActivitySummaryDto {
  id: number;
  title: string;
  activityType: string;
  visibleFrom: Date | null;
  uploadsOpenAt: Date | null;
  uploadsCloseAt: Date | null;
  maxFileSizeMb: number;
  attachmentCount: number;
  submissionCount: number;
  createdAt: Date;
}

export interface PracticalActivityDetailDto extends PracticalActivitySummaryDto {
  subject_id: number;
  description: string;
  allowedMimeTypes: string[];
  scoreColumnId: number | null;
  attachments: ActivityAttachmentDto[];
}

export interface CreatePracticalActivityDto {
  title: string;
  activityType?: string;
  description?: string;
  visibleFrom?: string;
  uploadsOpenAt?: string;
  uploadsCloseAt?: string;
  allowedMimeTypes?: string[];
  maxFileSizeMb?: number;
  scoreColumnId?: number;
}

export interface UpdatePracticalActivityDto {
  title?: string;
  activityType?: string;
  description?: string;
  visibleFrom?: string | null;
  uploadsOpenAt?: string | null;
  uploadsCloseAt?: string | null;
  allowedMimeTypes?: string[];
  maxFileSizeMb?: number;
  scoreColumnId?: number | null;
}

export interface GradeSubmissionDto {
  score?: number;
  comment?: string;
}

/** One "AntiCheat" duplicate-file group: submissions across the activity that share an identical file content-hash. */
export interface DuplicateGroupDto {
  files: {
    submissionId: number;
    studentId: number;
    studentName: string;
    fileId: number;
    fileName: string;
  }[];
}
