export interface UpdatePostDto {
  title?: string;
  content?: string;
  isPublished?: boolean;
  publishAt?: Date | null;
  expiresAt?: Date | null;
  lockAfter?: Date | null;
  notifyOnPublish?: boolean;
  publishToAllGroups?: boolean;
}
