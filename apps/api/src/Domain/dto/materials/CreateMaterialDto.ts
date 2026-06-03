export interface CreateMaterialDto {
  title: string;
  description?: string;
  folder?: string;
  publishAt?: Date | null;
  expiresAt?: Date | null;
  lockAfter?: Date | null;
  notifyOnPublish?: boolean;
}
