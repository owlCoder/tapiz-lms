export type DraftContent = Record<string, unknown>;

export interface DraftDto {
  id: number;
  entityType: string;
  entityId: number | null;
  assistantId: number;
  subjectId: number | null;
  content: DraftContent;
  updatedAt: Date;
  expiresAt: Date;
}
