export interface CreateMaterialDto {
  title: string;
  description?: string;
  folder?: string;
  isPublished?: boolean;
  publishAt?: Date | null;
  expiresAt?: Date | null;
  lockAfter?: Date | null;
  notifyOnPublish?: boolean;
}
