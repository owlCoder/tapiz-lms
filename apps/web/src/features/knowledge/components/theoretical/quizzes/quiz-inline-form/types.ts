import type { Dispatch, SetStateAction } from "react";
import type { QuestionBankSummaryDto, QuestionTagDto } from "../../../../models/QuestionBank";
import type { QuizDetailDto } from "../../../../models/Quiz";

export type FormMode = "create" | "edit" | "duplicate";

export interface QuizFormState {
  title: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: string;
  maxAttempts: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsAfter: "submission" | "closing";
  showDetailedResults: boolean;
  selectedQuestionIds: number[];
  randomCount: string;
  drawCount: string;
  scoreColumnId: number | null;
  penaltyPercent: string;
  drawMode: "fixed" | "bank";
  drawBankId: number | null;
  drawTagIds: number[];
  isPractice: boolean;
  lockdownMode: boolean;
}

export interface QuizInlineFormProps {
  mode: FormMode;
  subjectId: number;
  banks: QuestionBankSummaryDto[];
  form: QuizFormState;
  setForm: Dispatch<SetStateAction<QuizFormState>>;
  editingQuiz: QuizDetailDto | null;
  onCreated: () => void;
  onCancel: () => void;
}

export interface QuizQuestionSelectionData {
  banks: QuestionBankSummaryDto[];
  form: QuizFormState;
  setForm: Dispatch<SetStateAction<QuizFormState>>;
  selectedBankId: number | null;
  bankTags: QuestionTagDto[];
  allQuestionsInBank: Array<{ id: number; text: string; points: number }>;
  showTagDistribution: boolean;
  setShowTagDistribution: Dispatch<SetStateAction<boolean>>;
  tagDistribution: Record<number, string>;
  setTagDistribution: Dispatch<SetStateAction<Record<number, string>>>;
}

export interface QuizQuestionSelectionActions {
  onSelectBank: (bankId: number) => void;
  onToggleQuestion: (questionId: number) => void;
  onSelectRandom: () => void;
  onSelectAllQuestions: () => void;
  onClearSelectedQuestions: () => void;
  onDrawByTagDistribution: () => void;
}

export type { ScoreColumnOption } from "../../../../../scoresheet";
