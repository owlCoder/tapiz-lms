export class Question {
  id!: number;
  bank_id!: number;
  text!: string;
  type!: "single" | "multiple" | "truefalse";
  points!: number;
  explanation!: string | null;
  position!: number;
  createdAt!: Date;
}
