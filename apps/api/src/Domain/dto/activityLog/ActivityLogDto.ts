export type ActivityEntity =
  | "post"
  | "material"
  | "quiz"
  | "form"
  | "session"
  | "scoresheet"
  | "practical";

export type ActivityAction =
  | "created"
  | "updated"
  | "deleted"
  | "published"
  | "unpublished"
  | "locked"
  | "graded"
  | "submitted";

export interface ActivityLogDto {
  id: number;
  assistantId: number | null;
  facultyId: number | null;
  subjectId: number | null;
  entity: ActivityEntity;
  action: ActivityAction;
  entityId: number | null;
  entityTitle: string;
  createdAt: Date;
}

export interface LogEntryInput {
  assistantId?: number | null;
  facultyId?: number | null;
  subjectId?: number | null;
  entity: ActivityEntity;
  action: ActivityAction;
  entityId?: number | null;
  entityTitle?: string;
}
