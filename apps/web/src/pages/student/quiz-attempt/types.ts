import type { AttemptQuestionDto, AttemptResultDto, QuizAttemptStartDto } from "../../../features/knowledge/models/Quiz";

export type QuizAttemptPhase = "loading" | "attempt" | "result";

export interface QuizAttemptInProgressProps {
  attempt: QuizAttemptStartDto;
  currentQ: number;
  answers: Map<number, number[]>;
  remaining: number | null;
  isSubmitPending: boolean;
  showSubmitConfirm: boolean;
  onSetCurrentQ: (index: number) => void;
  onToggleOption: (questionId: number, optionId: number, questionType: AttemptQuestionDto["type"]) => void;
  onOpenSubmitConfirm: () => void;
  onCloseSubmitConfirm: () => void;
  onSubmit: () => void;
}

export interface QuizAttemptResultProps {
  title: string | null;
  result: AttemptResultDto;
  onClose: () => void;
}
