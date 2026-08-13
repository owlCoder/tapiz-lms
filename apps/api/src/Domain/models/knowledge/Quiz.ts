export class Quiz {
  id!: number;
  title!: string;
  subject_id!: number;
  assistant_id!: number;
  opensAt!: Date | null;
  closesAt!: Date | null;
  durationMinutes!: number | null;
  maxAttempts!: number;
  shuffleQuestions!: boolean;
  shuffleOptions!: boolean;
  showResultsAfter!: "submission" | "closing";
  showDetailedResults!: boolean;
  scoreColumnId!: number | null;
  penaltyPercent!: number | null;
  drawCount!: number | null;
  drawMode!: "fixed" | "bank";
  drawBankId!: number | null;
  drawTagIds!: number[] | null;
  isPractice!: boolean;
  /** Lockdown mode (#41): run the attempt fullscreen and record departures. Advisory only. */
  lockdownMode!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}
