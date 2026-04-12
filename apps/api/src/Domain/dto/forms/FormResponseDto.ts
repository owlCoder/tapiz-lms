export interface FormResponseDto {
  id: number;
  answers: Record<string, string | string[]>;
  submittedAt: Date;
}
