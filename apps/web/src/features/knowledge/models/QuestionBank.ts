export interface QuestionOptionDto {
  id: number;
  text: string;
  position: number;
}

export interface QuestionOptionWithCorrectDto extends QuestionOptionDto {
  is_correct: boolean;
}

export interface QuestionSummaryDto {
  id: number;
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  position: number;
}

export interface QuestionDetailDto extends QuestionSummaryDto {
  explanation: string | null;
  options: QuestionOptionWithCorrectDto[];
  tags?: QuestionTagDto[];
}

export interface QuestionBankSummaryDto {
  id: number;
  name: string;
  subject_id: number;
  questionCount: number;
  createdAt: string;
  updatedAt: string;
  isLinked: boolean;
}

export interface QuestionBankDetailDto extends QuestionBankSummaryDto {
  questions: QuestionDetailDto[];
}

export interface QuestionDrawDto {
  id: number;
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  tags?: Array<{
    id: number;
    name: string;
    color: string;
  }>;
}

export interface QuestionTagDto {
  id: number;
  bank_id: number;
  name: string;
  color: string;
}

export interface BankDeleteSummaryDto {
  hasCompletedAttempts: boolean;
  hasUnscoredAttempts: boolean;
  totalAttempts: number;
}

export interface BankAttemptExportRowDto {
  quizTitle: string;
  studentIndex: number;
  smer: string;
  enrollmentYear: number;
  firstName: string;
  lastName: string;
  score: number;
  maxScore: number;
  submittedAt: string;
}
