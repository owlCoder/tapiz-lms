export class SubmissionFile {
  id!: number;
  submission_id!: number;
  fileId!: string;
  fileName!: string;
  mimeType!: string;
  size!: number;
  uploadedAt!: Date;
  contentHash!: string | null;
}
