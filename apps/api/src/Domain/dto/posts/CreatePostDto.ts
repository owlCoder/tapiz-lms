import type { CreatePollOptionDto } from "./PollOptionDto";

export interface CreatePostDto {
  title: string;
  content: string;
  isPublished?: boolean;
  publishAt?: Date | null;
  expiresAt?: Date | null;
  lockAfter?: Date | null;
  notifyOnPublish?: boolean;
  publishToAllGroups?: boolean;
  /** When present (2+ options), the post is created with an attached poll. Omit entirely for a plain post. */
  pollOptions?: CreatePollOptionDto[];
  pollClosesAt?: Date | null;
}
