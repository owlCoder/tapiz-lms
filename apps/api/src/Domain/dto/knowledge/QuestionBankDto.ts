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
  tags?: Array<{ id: number; name: string; color: string }>;
}

export interface QuestionBankSummaryDto {
  id: number;
  name: string;
  subject_id: number;
  questionCount: number;
  createdAt: Date;
  updatedAt: Date;
  isLinked: boolean;
}

export interface QuestionBankDetailDto extends QuestionBankSummaryDto {
  questions: QuestionDetailDto[];
}

export interface CreateQuestionBankDto {
  name: string;
}

export interface UpdateQuestionBankDto {
  name?: string;
}

export interface CreateQuestionDto {
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  explanation?: string;
  options: { text: string; is_correct: boolean }[];
}

export interface CreateBulkQuestionsDto {
  questions: CreateQuestionDto[];
}

export interface UpdateQuestionDto {
  text?: string;
  type?: "single" | "multiple" | "truefalse";
  points?: number;
  explanation?: string;
  options?: { text: string; is_correct: boolean }[];
}

export interface ImportBankDto {
  name: string;
  subjectId: number;
  assistantId: number;
  questions: Array<CreateQuestionDto & {
    tags?: Array<{ name: string; color: string }>;
  }>;
}

export interface ImportBankResultDto {
  id: number;
  name: string;
  questionCount: number;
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
