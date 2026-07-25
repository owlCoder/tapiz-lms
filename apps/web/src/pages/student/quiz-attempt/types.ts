import type { AttemptQuestionDto, AttemptResultDto, QuizAttemptStartDto } from "../../../features/knowledge";

export type QuizAttemptPhase = "loading" | "attempt" | "result";

export interface QuizAttemptInProgressProps {
  attempt: QuizAttemptStartDto;
  currentQ: number;
  answers: Map<number, number[]>;
  remaining: number | null;
  isSubmitPending: boolean;
  /** Shown inline so a failed submit never unmounts the attempt and loses the student's answers. */
  submitError: string | null;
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

