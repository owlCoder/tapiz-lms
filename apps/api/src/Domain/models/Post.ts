export class Post {
  id!: number;
  title!: string;
  content!: string;
  isPublished!: boolean;
  subject_id!: number;
  assistant_id!: number;
  publishAt!: Date | null;
  expiresAt!: Date | null;
  lockAfter!: Date | null;
  notifyOnPublish!: boolean;
  publishToAllGroups!: boolean;
  /** When set, the post sorts above unpinned ones; among pinned posts, most recent first. */
  pinnedAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
