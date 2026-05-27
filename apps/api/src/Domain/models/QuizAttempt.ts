export class QuizAttempt {
  id!: number;
  quiz_id!: number;
  student_id!: number;
  questionOrder!: number[];
  optionOrders!: Record<number, number[]>;
  startedAt!: Date;
  submittedAt!: Date | null;
  score!: number | null;
  maxScore!: number | null;
  draftAnswers!: Record<number, number[]>;
}
