export interface UpdateMaterialDto {
  title?: string;
  description?: string;
  folder?: string;
  sortOrder?: number;
  isLocked?: boolean;
  isPublished?: boolean;
  publishAt?: Date | null;
  expiresAt?: Date | null;
  lockAfter?: Date | null;
  notifyOnPublish?: boolean;
}
