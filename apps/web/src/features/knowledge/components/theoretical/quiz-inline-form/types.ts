import type { Dispatch, SetStateAction } from "react";
import type { QuestionBankSummaryDto } from "../../../models/QuestionBank";
import type { QuizDetailDto } from "../../../models/Quiz";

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

export type { ScoreColumnOption } from "../../../../scoresheet";
