export interface ActivityAttachmentDto {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface SubmissionFileDto {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface MySubmissionDto {
  id: number;
  score: number | null;
  comment: string | null;
  submittedAt: string;
  files: SubmissionFileDto[];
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
  submittedAt: string;
  files: SubmissionFileDto[];
}

export interface PracticalActivitySummaryDto {
  id: number;
  title: string;
  activityType: string;
  visibleFrom: string | null;
  uploadsOpenAt: string | null;
  uploadsCloseAt: string | null;
  maxFileSizeMb: number;
  attachmentCount: number;
  submissionCount: number;
  createdAt: string;
}

export interface PracticalActivityDetailDto extends PracticalActivitySummaryDto {
  description: string;
  allowedMimeTypes: string[];
  scoreColumnId: number | null;
  attachments: ActivityAttachmentDto[];
}
